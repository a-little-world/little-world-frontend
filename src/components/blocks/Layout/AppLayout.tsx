import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import {
  Navigate,
  Outlet,
  useLocation,
  useSearchParams,
} from 'react-router-dom';
import styled, { css } from 'styled-components';
import useSWR from 'swr';

import {
  ACTIVE_CALL_ROOMS_ENDPOINT,
  MATCHES_ENDPOINT,
  PENDING_SURVEY_ENDPOINT,
  USER_ENDPOINT,
} from '../../../api/endpoints';
import {
  afterSubmitScreen,
  dismissSurvey,
  markSurveyShown,
  PendingSurvey,
  submitSurvey,
  SurveyAnswers,
} from '../../../api/surveys';
import { pagesWithViewportHeight, USER_TYPES } from '../../../constants/index';
import {
  useCallSetupStore,
  useConnectedCallStore,
} from '../../../features/stores';
import useModalManagerStore, {
  ModalTypes,
} from '../../../features/stores/modalManager';
import { blockIncomingCall } from '../../../features/swr/wsBridgeMutations';
import {
  getAppRoute,
  ONBOARDING_ROUTE,
  RANDOM_CALLS_ROUTE,
} from '../../../router/routes';
import LoadingScreen from '../../atoms/LoadingScreen';
import Modal from '../../atoms/Modal';
import CallSetup from '../Calls/CallSetup';
import IncomingCall from '../Calls/IncomingCall';
import MatchModal from '../Matching/MatchModal';
import MobileNavBar from '../MobileNavBar';
import Sidebar from '../Sidebar';
import Survey, { shouldSubmitOnClose } from '../Survey/Survey';

const Wrapper = styled.div<{ $isVH: boolean }>`
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  min-height: 100%;
  box-sizing: border-box;
  width: 100%;

  ${({ $isVH }) =>
    $isVH &&
    css`
      height: 100%;
      max-height: 100%;
    `}

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      padding: ${theme.spacing.small};
      flex-direction: row;
      gap: ${theme.spacing.small};
    }

    @media (min-width: ${theme.breakpoints.large}) {
      padding: ${theme.spacing.large};
      gap: ${theme.spacing.large};
    }
  `};
`;

const Content = styled.section<{ $isVH: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  padding: 0;
  padding-bottom: ${({ theme }) => theme.spacing.medium};
  width: 100%;
  min-width: 0;
  flex: 1;
  background-color: ${({ theme }) => theme.color.surface.background};

  ${({ theme, $isVH }) => css`
    ${$isVH &&
    css`
      overflow: hidden;
      padding-bottom: ${theme.spacing.xxsmall};
    `}
    @media (min-width: ${theme.breakpoints.medium}) {
      padding: 0;
      gap: ${theme.spacing.small};
    }

    @media (min-width: ${theme.breakpoints.large}) {
      gap: ${theme.spacing.medium};
    }
  `};
`;

export const FullAppLayout = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { openModal, closeModal, dismissModal, isModalOpen } =
    useModalManagerStore();

  const { data: user, isLoading: isUserLoading } = useSWR(USER_ENDPOINT);
  const onboardingBasePath = getAppRoute(ONBOARDING_ROUTE);
  const isOnOnboardingRoute =
    location.pathname === onboardingBasePath ||
    location.pathname.startsWith(`${onboardingBasePath}/`);
  const isExternalSessionLobby = location.pathname.startsWith(
    `${getAppRoute(RANDOM_CALLS_ROUTE)}/`,
  );
  const shouldRedirectVolunteerToOnboarding =
    user?.profile?.user_type === USER_TYPES.volunteer &&
    !user?.isOnboarded &&
    !isOnOnboardingRoute &&
    !isExternalSessionLobby;

  const subPath = location.pathname.split('/').slice(2).join('/');
  const isVH = pagesWithViewportHeight.some(
    route => subPath === route || subPath.startsWith(`${route}/`),
  );
  const { data: matches } = useSWR(MATCHES_ENDPOINT, {
    revalidateOnMount: true,
  });
  const { data: activeCallRooms } = useSWR(ACTIVE_CALL_ROOMS_ENDPOINT);
  const activeCallRoom = activeCallRooms?.[0];
  const { disconnectedFromSession, disconnectFromCall } =
    useConnectedCallStore();

  // Zustand store hooks
  const { initCallSetup, callSetup, cancelCallSetup } = useCallSetupStore();

  const [showSidebarMobile, setShowSidebarMobile] = useState(false);

  const { data: pendingSurveyData, mutate: refetchPendingSurvey } = useSWR(
    PENDING_SURVEY_ENDPOINT,
  );
  const pendingSurvey: PendingSurvey | null = pendingSurveyData?.survey ?? null;
  const surveyAnswersRef = useRef<SurveyAnswers>({});
  const acknowledgedSurveyId = useRef<number | null>(null);
  const [surveyError, setSurveyError] = useState<string | null>(null);
  // Held after a successful answer that has a follow-up screen, so a pending refetch cannot
  // unmount the card and close this modal while that screen is showing.
  const [keptSurvey, setKeptSurvey] = useState<PendingSurvey | null>(null);
  // Once a card is open, a pending refetch can be null because marking it shown started the
  // cooldown. Keep the card until the user submits or closes it.
  const [heldSurvey, setHeldSurvey] = useState<PendingSurvey | null>(null);
  const shownSurvey = keptSurvey ?? pendingSurvey ?? heldSurvey;

  const unconfirmedMatch = matches?.unconfirmed?.results?.[0] ?? null;
  const proposals = matches?.proposed?.results ?? [];

  // Manage the top navbar & extra case where a user profile is selected ( must include the backup button top left instead of the hamburger menu )
  useEffect(() => {
    setShowSidebarMobile(false);
  }, [location]);

  useEffect(() => {
    if (
      activeCallRoom?.room_uuid &&
      activeCallRoom.room_uuid !== disconnectedFromSession
    ) {
      openModal(ModalTypes.INCOMING_CALL.id);
    } else dismissModal(ModalTypes.INCOMING_CALL.id);
  }, [activeCallRoom?.uuid, disconnectedFromSession]);

  // Initialize call setup from query param on page load
  useEffect(() => {
    const callSetupUserId = searchParams.get('call-setup');
    if (callSetupUserId && !callSetup) {
      initCallSetup({ userId: callSetupUserId });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Only run on mount

  // Add query param when call setup is initiated
  useEffect(() => {
    if (callSetup?.userId) {
      const currentCallSetupParam = searchParams.get('call-setup');
      if (currentCallSetupParam !== callSetup.userId) {
        setSearchParams(prev => {
          const newParams = new URLSearchParams(prev);
          newParams.set('call-setup', callSetup.userId);
          return newParams;
        });
      }
    }
  }, [callSetup?.userId, searchParams, setSearchParams]);

  useEffect(() => {
    if (callSetup?.userId) {
      openModal(ModalTypes.CALL_SETUP.id);
    } else dismissModal(ModalTypes.CALL_SETUP.id);
  }, [callSetup?.userId]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const shouldShowMatchModal = Boolean(
      matches?.proposed?.results?.length ||
      matches?.unconfirmed?.results?.length,
    );

    if (shouldShowMatchModal) {
      openModal(ModalTypes.MATCH.id);
    } else dismissModal(ModalTypes.MATCH.id);
  }, [matches]); // eslint-disable-line

  // Polling is the whole delivery mechanism. A route change is the natural moment to look:
  // leaving a call navigates, so the post-call survey arrives without needing a live socket.
  useEffect(() => {
    refetchPendingSurvey();
  }, [location.pathname, refetchPendingSurvey]);

  useEffect(() => {
    if (pendingSurvey) setHeldSurvey(pendingSurvey);
  }, [pendingSurvey?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (keptSurvey) return;
    if (!pendingSurvey) {
      // Do not close an already-open card: the close handlers own that, and a pending
      // refetch returns null once the shown offer is inside its cooldown.
      if (!heldSurvey) dismissModal(ModalTypes.SURVEY.id);
      return;
    }

    openModal(ModalTypes.SURVEY.id);
    setSurveyError(null);
    surveyAnswersRef.current = {};

    // Confirms the card reached the user, which is what the offer count is measured against.
    if (acknowledgedSurveyId.current !== pendingSurvey.id) {
      acknowledgedSurveyId.current = pendingSurvey.id;
      markSurveyShown(pendingSurvey.id).catch(() => null);
    }
  }, [pendingSurvey?.id, keptSurvey]); // eslint-disable-line react-hooks/exhaustive-deps

  const onAnswerCall = () => {
    initCallSetup({ userId: activeCallRoom?.partner?.id });
    closeModal();
  };

  const onRejectCall = () => {
    if (activeCallRoom?.partner?.id) {
      disconnectFromCall({
        sessionId: activeCallRoom.room_uuid,
        partnerId: activeCallRoom.partner.id,
      }); // ensure call doesn't re-appear
      blockIncomingCall(activeCallRoom.partner.id, activeCallRoom.room_uuid);
    }
    closeModal();
  };

  /** Resolves to whether the submit went through, so closing can fall back to a dismissal. */
  const handleSurveySubmit = async (answers: SurveyAnswers) => {
    const survey = keptSurvey ?? pendingSurvey ?? heldSurvey;
    if (!survey) return false;
    const followUp = afterSubmitScreen(survey);
    try {
      await submitSurvey({ surveyId: survey.id, answers });
      if (followUp) {
        setKeptSurvey(survey);
        return true;
      }
      setHeldSurvey(null);
      closeModal();
      await refetchPendingSurvey();
      return true;
    } catch (error: any) {
      setSurveyError(error?.message ?? null);
      return false;
    }
  };

  /**
   * Closing the modal is not the same as declining: an answer the user already gave is worth
   * keeping, so a complete answer set is submitted and anything else is a dismissal.
   */
  const handleSurveyClose = async () => {
    if (keptSurvey) {
      // The answer is already saved. Drop the offer before releasing the card, so this effect
      // does not reopen the form from the stale pending response.
      await refetchPendingSurvey({ survey: null }, { revalidate: true });
      setKeptSurvey(null);
      setHeldSurvey(null);
      closeModal();
      return;
    }

    const survey = pendingSurvey ?? heldSurvey;
    if (!survey) {
      closeModal();
      return;
    }

    const answers = surveyAnswersRef.current;
    if (
      shouldSubmitOnClose(survey.questions, answers) &&
      (await handleSurveySubmit(answers))
    ) {
      return;
    }

    setHeldSurvey(null);
    closeModal();
    await dismissSurvey(survey.id).catch(() => null);
    await refetchPendingSurvey();
  };

  const handleSurveyAnswersChange = useCallback((answers: SurveyAnswers) => {
    surveyAnswersRef.current = answers;
  }, []);

  if (isUserLoading && !user) {
    return (
      <Wrapper $isVH={isVH}>
        <LoadingScreen />
      </Wrapper>
    );
  }

  if (shouldRedirectVolunteerToOnboarding) {
    return <Navigate to={onboardingBasePath} replace />;
  }

  return (
    <Wrapper $isVH={isVH}>
      <Sidebar
        sidebarMobile={{ get: showSidebarMobile, set: setShowSidebarMobile }}
        isVH={isVH}
      />
      <MobileNavBar setShowSidebarMobile={setShowSidebarMobile} />

      <Content $isVH={isVH}>{children || <Outlet />}</Content>

      <Modal
        open={isModalOpen(ModalTypes.CALL_SETUP.id)}
        onClose={() => {
          cancelCallSetup();
          setSearchParams(prev => {
            const newParams = new URLSearchParams(prev);
            newParams.delete('call-setup');
            return newParams;
          });
          closeModal();
        }}
        label={t('pcs_main_heading')}
      >
        <CallSetup
          onJoined={() => {
            cancelCallSetup();
            dismissModal(ModalTypes.CALL_SETUP.id);
          }}
          userPk={callSetup?.userId as string}
        />
      </Modal>

      <Modal
        open={isModalOpen(ModalTypes.SURVEY.id) && !!shownSurvey}
        onClose={handleSurveyClose}
        closeOnBackdropClick={false}
        label={
          keptSurvey
            ? afterSubmitScreen(keptSurvey)?.title || keptSurvey.title
            : shownSurvey?.title
        }
      >
        {!!shownSurvey && (
          <Survey
            key={shownSurvey.id}
            survey={shownSurvey}
            onAnswersChange={handleSurveyAnswersChange}
            onSubmit={handleSurveySubmit}
            submitError={surveyError}
          />
        )}
      </Modal>
      <Modal
        open={isModalOpen(ModalTypes.INCOMING_CALL.id)}
        onClose={onRejectCall}
        label={
          activeCallRoom?.partner?.first_name
            ? `${activeCallRoom.partner.first_name} ${t('pcs_waiting')}`
            : undefined
        }
      >
        <IncomingCall
          userProfile={activeCallRoom?.partner}
          onAnswerCall={onAnswerCall}
          onRejectCall={onRejectCall}
        />
      </Modal>

      <MatchModal
        open={isModalOpen(ModalTypes.MATCH.id)}
        onClose={closeModal}
        unconfirmedMatch={unconfirmedMatch}
        proposals={proposals}
      />
    </Wrapper>
  );
};

export default FullAppLayout;
