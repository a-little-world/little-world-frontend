import { useCallback, useEffect, useRef, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  CardContent,
  CardFooter,
  CardHeader,
  Checkbox,
  ClockIcon,
  ExclamationIcon,
  Loading,
  LoadingSizes,
  StatusMessage,
  StatusTypes,
  Tags,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import {
  DevicePermissionError,
  LocalUserChoices,
  PreJoin,
  PreJoinValues,
} from '@livekit/components-react';
import { useTranslation } from 'react-i18next';
import { type NiceAvatarProps } from 'react-nice-avatar';
import { useNavigate } from 'react-router-dom';
import styled, { css, useTheme } from 'styled-components';
import useSWR, { mutate } from 'swr';

import {
  IS_AUTHENTICATED_ENDPOINT,
  UPCOMING_LOBBIES_ENDPOINT,
  USER_ENDPOINT,
} from '../../../api/endpoints';
import { navigateToLogin } from '../../../api/helpers';
import {
  acceptMatch,
  authenticateRoom,
  exitLobby,
  getLobbyStatus,
  joinLobby,
  rejectMatch,
  setLearnerCalls,
  type LearnerCallsState,
} from '../../../api/randomCalls';
import { COMMUNITY_EVENT_FREQUENCIES } from '../../../constants';
import { environment } from '../../../environment';
import {
  getDeviceOptions,
  useCallTracksStore,
  useConnectedCallStore,
} from '../../../features/stores';
import { type UpcomingLobbyItem } from '../../../helpers/randomCalls';
import {
  getAppAbsoluteRoute,
  getAppRandomCallAfterRoute,
  getRandomCallRoute,
  LOGIN_ROUTE,
  RANDOM_CALLS_ROUTE,
} from '../../../router/routes';
import ProfileImage from '../../atoms/ProfileImage';
import { Schedule } from '../../atoms/Schedule';
import { CallSetupCard } from '../Calls/CallSetup';
import { TextField } from '../Profile/styles';
import LiveSupportLink from './LiveSupportLink';

type LobbyState = 'idle' | 'partner_found' | 'timeout' | 'rejected';
type RejectionReason =
  | 'user_rejected'
  | 'partner_rejected'
  | 'timeout'
  | 'error';

interface PartnerInfoInterface {
  id: string;
  name: string;
  image: string | NiceAvatarProps | null;
  image_type: string;
  description: string;
  /** Guest accounts (`User.is_temporary`) have no profile text. */
  is_temporary?: boolean;
  interests: string[];
}

interface MatchData {
  uuid: string;
  accepted: boolean;
  both_accepted: boolean;
  partner_rejected?: boolean;
  self_rejected?: boolean;
  partner: PartnerInfoInterface;
}

const ProposalCard = styled(CallSetupCard)`
  max-width: 500px;
`;

const RejectedCardHeader = styled(CardHeader)`
  gap: ${({ theme }) => theme.spacing.small};
`;

const PartnerInfo = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.small};
  margin-bottom: ${({ theme }) => theme.spacing.xsmall};
`;

const PartnerDetails = styled.div`
  text-align: center;
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xsmall};
`;

const Timer = styled.div`
  text-align: center;
`;

const LoadingOverlay = styled.div<{ $visible: boolean }>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(255, 255, 255, 0.85);
  display: ${({ $visible }) => ($visible ? 'flex' : 'none')};
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.medium};
  border-radius: ${({ theme }) => theme.radius.medium};
  z-index: 10;
  backdrop-filter: blur(2px);
`;

const Spinner = styled.div`
  width: 60px;
  height: 60px;
  border: 5px solid ${({ theme }) => theme.color.border.subtle};
  border-top: 5px solid ${({ theme }) => theme.color.text.primary};
  border-radius: 50%;
  animation: spin 0.8s linear infinite;

  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
`;

const LobbyLoading = styled(Loading)`
  position: absolute;
  top: ${({ theme }) => theme.spacing.small};
  right: 20px;
  height: auto;
  color: ${({ theme }) => theme.color.text.title};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      top: ${theme.spacing.medium};
      right: ${theme.spacing.medium};
    }
  `}
`;
const RelativeCard = styled(ProposalCard)`
  position: relative;
`;

const LearnerCallsOption = styled.label`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  cursor: pointer;
  margin-bottom: ${({ theme }) => theme.spacing.xxsmall};
`;

const StackedDescriptions = styled.div`
  display: grid;
`;

const StackedDescription = styled(Text)<{ $hidden: boolean }>`
  grid-area: 1 / 1;
  visibility: ${({ $hidden }) => ($hidden ? 'hidden' : 'visible')};
`;

const LearnerCallsCheckbox: typeof Checkbox = styled(Checkbox)`
  flex-shrink: 0;
`;

const RandomCallSetup = ({
  onCancel,
  onJoinComplete,
  hasJoinedLobby,
  activeUsersCount = 0,
  liveSupportUrl,
  limitedPartners = false,
  onDeviceChoicesChange,
  onPermissionErrorsChange,
  learnerCalls,
  onLearnerCallsChange,
  error,
}: {
  onCancel: () => void;
  onJoinComplete: () => void;
  hasJoinedLobby: boolean;
  activeUsersCount?: number;
  liveSupportUrl?: string | null;
  /** Learner session: the wait is because the partners are already in a call. */
  limitedPartners?: boolean;
  onDeviceChoicesChange: (choices: LocalUserChoices | null) => void;
  onPermissionErrorsChange: (errors: {
    audio: boolean;
    video: boolean;
  }) => void;
  /** From the lobby status; the server decides when a learner may opt in. */
  learnerCalls?: LearnerCallsState;
  onLearnerCallsChange: (accepted: boolean) => void;
  error?: string | null;
}) => {
  const { t } = useTranslation();
  const { data: user } = useSWR(USER_ENDPOINT);
  const username = user?.profile?.first_name;
  const [countdown, setCountdown] = useState<number | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const [permissionsGranted, setPermissionsGranted] = useState(false);
  const [audioPermissionError, setAudioPermissionError] = useState(false);
  const [videoPermissionError, setVideoPermissionError] = useState(false);
  const [deviceChoices, setDeviceChoices] = useState<LocalUserChoices | null>(
    null,
  );

  // Start countdown when permissions are granted
  useEffect(() => {
    if (permissionsGranted && countdown === null && !hasJoinedLobby) {
      setCountdown(5);
    }
  }, [permissionsGranted, countdown, hasJoinedLobby]);

  // Countdown timer
  useEffect(() => {
    if (isJoining || countdown === null || countdown <= 0) {
      return () => {};
    }

    const timer = setTimeout(() => {
      if (countdown === 1) {
        setIsJoining(true);
        setCountdown(0);
        onJoinComplete();
      } else {
        setCountdown(countdown - 1);
      }
    }, 1000);

    return () => {
      clearTimeout(timer);
    };
  }, [countdown, isJoining, onJoinComplete]);

  // Clear joining state once the parent confirms we're in the lobby
  useEffect(() => {
    if (hasJoinedLobby) {
      setIsJoining(false);
    }
  }, [hasJoinedLobby]);

  // Update parent when device choices change
  useEffect(() => {
    onDeviceChoicesChange(deviceChoices);
  }, [deviceChoices, onDeviceChoicesChange]);

  // Update parent when permission errors change
  useEffect(() => {
    onPermissionErrorsChange({
      audio: audioPermissionError,
      video: videoPermissionError,
    });
  }, [audioPermissionError, videoPermissionError, onPermissionErrorsChange]);

  const handleError = useCallback((e: Error) => {
    if (e instanceof DevicePermissionError) {
      if (e.deviceType === 'audio') {
        setAudioPermissionError(true);
      } else if (e.deviceType === 'video') {
        setVideoPermissionError(true);
      }
    }
  }, []);

  const handleValidate = useCallback((values: PreJoinValues) => {
    // Check if at least one device is available
    const hasDevice = values.audioAvailable || values.videoAvailable;
    if (hasDevice) {
      setPermissionsGranted(true);
    }

    // Store device choices whenever they're validated
    if (hasDevice) {
      setDeviceChoices({
        username: username || '',
        audioEnabled: values.audioEnabled ?? false,
        videoEnabled: values.videoEnabled ?? false,
        audioDeviceId: values.audioDeviceId,
        videoDeviceId: values.videoDeviceId,
        audioAvailable: values.audioAvailable ?? false,
        videoAvailable: values.videoAvailable ?? false,
      } as LocalUserChoices);
    }

    if (values.videoAvailable) {
      setVideoPermissionError(false);
    }
    if (values.audioAvailable) {
      setAudioPermissionError(false);
    }

    return hasDevice;
  }, []);

  const othersOnline = hasJoinedLobby
    ? activeUsersCount > 1
    : activeUsersCount > 0;

  let descriptionKey = 'random_calls.lobby_description_waiting';
  if (limitedPartners && hasJoinedLobby) {
    // `activeUsersCount` counts other learners too, so it cannot tell whether a partner is free.
    // In a learner session, waiting once in the lobby means the few partners are in calls.
    descriptionKey = 'random_calls.lobby_description_waiting_partners';
  } else if (othersOnline) {
    descriptionKey = 'random_calls.lobby_description';
  }
  // Offered after a long wait: the description explains the checkbox below it.
  const showLearnerCalls = hasJoinedLobby && !!learnerCalls?.available;

  let cancelButtonLabel = t('random_calls.lobby_cancel_search');
  if (!permissionsGranted) {
    cancelButtonLabel = t('random_calls.lobby_enable_mic_or_video_to_join');
  } else if (isJoining || (countdown === 0 && !hasJoinedLobby)) {
    cancelButtonLabel = t('random_calls.lobby_connecting');
  } else if (!hasJoinedLobby && countdown !== null) {
    cancelButtonLabel = t('random_calls.lobby_joining_in_x_seconds', {
      seconds: countdown,
    });
  }

  return (
    <CallSetupCard>
      <LobbyLoading size={LoadingSizes.Small} inline />
      <CardHeader>{t('random_calls.lobby_title')}</CardHeader>
      <CardContent>
        {showLearnerCalls && learnerCalls ? (
          // Both texts take the same cell and only one is visible, so the card keeps the height
          // of the longer one and does not jump when the checkbox is ticked.
          <StackedDescriptions>
            {[false, true].map(accepted => (
              <StackedDescription
                key={String(accepted)}
                center
                $hidden={learnerCalls.accepted !== accepted}
                aria-hidden={learnerCalls.accepted !== accepted}
              >
                {t(
                  accepted
                    ? 'random_calls.lobby_description_learner_calls_accepted'
                    : 'random_calls.lobby_description_learner_calls',
                )}
              </StackedDescription>
            ))}
          </StackedDescriptions>
        ) : (
          <Text center>{t(descriptionKey)}</Text>
        )}
        {showLearnerCalls && learnerCalls && (
          <LearnerCallsOption htmlFor="random-call-learner-calls">
            <LearnerCallsCheckbox
              id="random-call-learner-calls"
              checked={learnerCalls.accepted}
              required={false}
              onCheckedChange={value => onLearnerCallsChange(value === true)}
            />
            <Text tag="span" type={TextTypes.Body5}>
              {t('random_calls.lobby_learner_calls')}
            </Text>
          </LearnerCallsOption>
        )}
        <LiveSupportLink url={liveSupportUrl} center />
        <PreJoin
          camLabel={t('pcs_camera_label')}
          micLabel={t('pcs_mic_label')}
          joinLabel={t('pcs_btn_join_call')}
          onValidate={handleValidate}
          onError={handleError}
          defaults={{ username }}
          persistUserChoices={false}
        />
        {error && (
          <StatusMessage type={StatusTypes.Error} visible>
            {error}
          </StatusMessage>
        )}
      </CardContent>
      <CardFooter align="center">
        <Button
          disabled={
            !permissionsGranted ||
            isJoining ||
            (!hasJoinedLobby && countdown !== null)
          }
          appearance={ButtonAppearance.Secondary}
          onClick={onCancel}
          size={ButtonSizes.Stretch}
          loading={isJoining}
        >
          {cancelButtonLabel}
        </Button>
      </CardFooter>
    </CallSetupCard>
  );
};

const PartnerProposal = ({
  matchData,
  onAccept,
  onReject,
  isAccepting = false,
  error,
  timeoutSeconds,
  liveSupportUrl,
}: {
  matchData: MatchData;
  onAccept: () => void;
  onReject: (reason?: 'user_rejected' | 'timeout') => void;
  isAccepting?: boolean;
  error?: string | null;
  timeoutSeconds: number;
  liveSupportUrl?: string | null;
}) => {
  const { t } = useTranslation();
  const [timeLeft, setTimeLeft] = useState(timeoutSeconds);
  const theme = useTheme();

  useEffect(() => {
    setTimeLeft(timeoutSeconds);
  }, [matchData.uuid, timeoutSeconds]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          clearInterval(timer);
          onReject('timeout');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      clearInterval(timer);
    };
  }, [onReject]);

  const { partner } = matchData;

  return (
    <RelativeCard className="" size={undefined}>
      <LoadingOverlay $visible={isAccepting}>
        <Spinner />
        <Text type={TextTypes.Body3} bold>
          {t('random_calls.waiting_on_partner_response', {
            name: partner.name,
          })}
        </Text>
      </LoadingOverlay>

      <CardHeader marginBottom={0}>
        {t('random_calls.partner_found')}
      </CardHeader>
      <CardContent marginBottom={theme.spacing.medium}>
        <Timer>
          <Text type={TextTypes.Body3} bold>
            <ClockIcon width={16} height={16} /> {timeLeft}s
          </Text>
        </Timer>
        <PartnerInfo>
          <ProfileImage
            image={partner.image}
            imageType={partner.image_type}
            circle
            size="small"
          />
          <PartnerDetails>
            <Text type={TextTypes.Body4} bold>
              {partner.name}
            </Text>
            {!partner.is_temporary && partner.description?.trim() ? (
              <TextField>{partner.description}</TextField>
            ) : null}
            {partner.interests.length > 0 && (
              <Tags content={partner.interests} />
            )}
          </PartnerDetails>
        </PartnerInfo>
        <Text type={TextTypes.Body5} center>
          {t('random_calls.accept_prompt')}
        </Text>
        <LiveSupportLink url={liveSupportUrl} center />
        {error && (
          <StatusMessage type={StatusTypes.Error} visible>
            {error}
          </StatusMessage>
        )}
      </CardContent>
      <CardFooter align="space-between">
        <Button
          appearance={ButtonAppearance.Secondary}
          onClick={() => onReject('user_rejected')}
          disabled={isAccepting}
        >
          {t('random_calls.proposal_reject')}
        </Button>
        <Button onClick={onAccept} disabled={isAccepting}>
          {t('random_calls.proposal_accept')}
        </Button>
      </CardFooter>
    </RelativeCard>
  );
};

const LobbyExpiredView = ({
  onClose,
  error,
}: {
  onClose: () => void;
  error?: string | null;
}) => {
  const { t } = useTranslation();
  const { data: upcomingLobbies } = useSWR<UpcomingLobbyItem[]>(
    UPCOMING_LOBBIES_ENDPOINT,
  );

  return (
    <ProposalCard>
      <CardHeader>{t('random_calls.expired_title')}</CardHeader>
      <CardContent>
        <Text>{t('random_calls.expired_description')}</Text>
        <Schedule
          title={t('random_calls.expired_schedule_heading')}
          sessions={upcomingLobbies ?? []}
          addToCalendar={{
            title: t('random_calls.title'),
            description: t('random_calls.description'),
            frequency: COMMUNITY_EVENT_FREQUENCIES.once,
            durationInMinutes: 60,
            link: getAppAbsoluteRoute(RANDOM_CALLS_ROUTE),
            size: ButtonSizes.Medium,
          }}
        />
        <Text>{t('random_calls.expired_additional_text')}</Text>
        {error && (
          <StatusMessage type={StatusTypes.Error} visible>
            {error}
          </StatusMessage>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={onClose} size={ButtonSizes.Stretch}>
          {t('random_calls.timeout_btn')}
        </Button>
      </CardFooter>
    </ProposalCard>
  );
};

const RejectedView = ({
  onReturnToLobby,
  reason,
  error,
}: {
  onReturnToLobby: () => void;
  reason: RejectionReason | null;
  error?: string | null;
}) => {
  const { t } = useTranslation();
  const theme = useTheme();

  const getTitleKey = () => {
    switch (reason) {
      case 'user_rejected':
        return 'random_calls.user_rejected_title';
      case 'partner_rejected':
        return 'random_calls.partner_rejected_title';
      case 'timeout':
        return 'random_calls.proposal_timeout_title';
      case 'error':
        return 'random_calls.error_title';
      default:
        return 'random_calls.rejected_title';
    }
  };

  const getDescriptionKey = () => {
    switch (reason) {
      case 'user_rejected':
        return 'random_calls.user_rejected_manual_description';
      case 'partner_rejected':
        return 'random_calls.partner_rejected_description';
      case 'timeout':
        return 'random_calls.user_rejected_timeout_description';
      case 'error':
        return 'random_calls.error_description';
      default:
        return 'random_calls.rejected_description';
    }
  };

  return (
    <ProposalCard>
      <RejectedCardHeader align="center" asContainer>
        <ExclamationIcon
          width={32}
          height={32}
          color={theme.color.text.error}
        />
        <Text tag="h3" type={TextTypes.Heading4} center>
          {t(getTitleKey())}
        </Text>
      </RejectedCardHeader>
      <CardContent>
        <Text center>{t(getDescriptionKey())}</Text>
        {error && (
          <StatusMessage type={StatusTypes.Error} visible>
            {error}
          </StatusMessage>
        )}
      </CardContent>
      <CardFooter>
        <Button onClick={onReturnToLobby} size={ButtonSizes.Stretch}>
          {t('random_calls.search_again')}
        </Button>
      </CardFooter>
    </ProposalCard>
  );
};

const RandomCallsLobby = ({
  lobbyUuid,
  onCancel,
  activeUsersCount = 0,
  liveSupportUrl,
  limitedPartners = false,
  exitPath,
  sessionExpiredPath,
}: {
  lobbyUuid: string;
  onCancel: () => void;
  activeUsersCount?: number;
  /** Confirmed partners only. The in-app lobby leaves this empty. */
  liveSupportUrl?: string | null;
  /** Learner session: few partners, so a wait means they are already in a call. */
  limitedPartners?: boolean;
  // Where a finished call sends the person. Omitted for the usual app lobby.
  exitPath?: string;
  /**
   * Where a replaced session goes. A partner page has no login form: a guest has no password,
   * so sending them to `/login` is a dead end. The app lobby leaves this empty and goes to login.
   */
  sessionExpiredPath?: string;
}) => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { connectToCall } = useConnectedCallStore();
  const postDisconnectRedirect =
    exitPath || getAppRandomCallAfterRoute(lobbyUuid);
  const [lobbyState, setLobbyState] = useState<LobbyState>('idle');
  const [statusAttemptId, setStatusAttemptId] = useState<string | null>(null);
  const [isAccepting, setIsAccepting] = useState(false);
  const [rejectionReason, setRejectionReason] =
    useState<RejectionReason | null>(null);
  const [matchData, setMatchData] = useState<MatchData | null>(null);
  const [hasJoinedLobby, setHasJoinedLobby] = useState(false);
  const [deviceChoices, setDeviceChoices] = useState<LocalUserChoices | null>(
    null,
  );
  const [audioPermissionError, setAudioPermissionError] = useState(false);
  const [videoPermissionError, setVideoPermissionError] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isManualRejectPending = useRef(false);

  const leaveLobbySilently = useCallback(async () => {
    if (!hasJoinedLobby) return;
    try {
      await exitLobby(lobbyUuid);
    } catch (_err: any) {
      // Ignore errors while transitioning to terminal states.
    } finally {
      setHasJoinedLobby(false);
    }
  }, [hasJoinedLobby, lobbyUuid]);

  // Poll lobby status every 2 seconds when in idle state, after joining, or when partner is found
  const { data: statusData, mutate: mutateRCState } = useSWR(
    hasJoinedLobby &&
      (lobbyState === 'idle' || lobbyState === 'partner_found') &&
      statusAttemptId
      ? `/api/random_calls/lobby/${lobbyUuid}/status?attempt=${statusAttemptId}`
      : null,
    getLobbyStatus,
    {
      refreshInterval: 2000,
      // SWR pauses its refresh loop while the document is hidden. A learner who is still on the
      // page but switched tabs must keep seeing the lobby (and a proposal offered while they
      // were away), so poll in the background too.
      refreshWhenHidden: true,
      onError: err => {
        // Only a 401/403 is an answer. A 500, a network blip or a paused request is not: SWR
        // retries and the lobby is still there.
        if (err?.status === 401 || err?.status === 403) {
          // This tab's magic-link session was replaced by a newer one (another tab or device).
          // Polling it forever leaves the person in a lobby the server no longer serves them.
          setLobbyState('timeout');
          leaveLobbySilently();
          mutate(USER_ENDPOINT, null, false);
          mutate(IS_AUTHENTICATED_ENDPOINT, false, false);
          if (environment.isNative) {
            navigateToLogin(true);
            return;
          }
          if (sessionExpiredPath) {
            // A guest on the partner page: no password, so login is a dead end. Back to the
            // session's page, where the access link can be requested again.
            navigate(sessionExpiredPath, { replace: true });
            return;
          }
          // Drop the cached signed-in answers first: the login route is `authRequired={false}`
          // and would otherwise bounce straight back to the app because it still sees a user.
          const next = `${window.location.pathname}${window.location.search}`;
          navigate(
            `/${LOGIN_ROUTE}?sessionExpired=true&next=${encodeURIComponent(next)}`,
            {
              replace: true,
            },
          );
          return;
        }
        // If lobby is not active or user not in lobby, show expired view
        if (err?.status === 400) {
          setLobbyState('timeout');
          leaveLobbySilently();
        }
      },
    },
  );

  // Check for matching
  useEffect(() => {
    if (!hasJoinedLobby) return;

    const matching = statusData?.matching as MatchData | undefined;

    // TODO: Improve handling of all possible states:
    // - lobby waiting for match = 'idle'
    // - lobby has matching = 'partner_found'
    if (matching) {
      // If both users have already accepted, skip proposal and go directly to call.
      if (matching.both_accepted) {
        setMatchData(matching);
        handleBothAccepted(matching);
        return;
      }

      // Partner rejected/timed out. Keep this in an explicit rejected view until user action.
      if (matching.partner_rejected) {
        setRejectionReason('partner_rejected');
        setLobbyState('rejected');
        setMatchData(null);
        setIsAccepting(false);
        leaveLobbySilently();
        return;
      }

      // Otherwise, show the proposal screen
      setMatchData(matching);
      if (lobbyState === 'idle') {
        setLobbyState('partner_found');
      }
      setError(null); // Clear any previous errors when transitioning to partner_found
    }

    // If match disappears while on proposal screen:
    // - after accepting: partner timed out/rejected -> show partner_rejected message
    // - before accepting: self timeout/no response path
    if (!matching && lobbyState === 'partner_found') {
      setMatchData(null);
      setIsAccepting(false);
      if (isManualRejectPending.current) {
        setRejectionReason('user_rejected');
        isManualRejectPending.current = false;
      } else if (isAccepting) {
        setRejectionReason('partner_rejected');
      } else {
        setRejectionReason('timeout');
      }
      setLobbyState('rejected');
      setError(null); // Clear errors when returning to idle
      leaveLobbySilently();
      return;
    }

    // Check if both accepted while waiting for partner
    if (
      matching?.both_accepted &&
      lobbyState === 'partner_found' &&
      isAccepting
    ) {
      // Both users accepted, proceed to room authentication
      // This will be handled by parent component
      handleBothAccepted(matching);
    }
  }, [statusData, lobbyState, isAccepting, hasJoinedLobby, leaveLobbySilently]);

  useEffect(() => {
    if (lobbyState === 'rejected' || lobbyState === 'timeout') {
      leaveLobbySilently();
    }
  }, [lobbyState, leaveLobbySilently]);

  const handleJoinComplete = useCallback(async () => {
    setError(null);
    try {
      await joinLobby(lobbyUuid);
      setStatusAttemptId(`${Date.now()}`);
      setHasJoinedLobby(true);
    } catch (err: any) {
      const errorMessage =
        err?.message || 'Failed to join lobby. Please try again.';
      setError(errorMessage);
      // On error, close the modal after a delay to show error
      setTimeout(() => {
        mutateRCState();
        onCancel();
      }, 3000);
    }
  }, [lobbyUuid, mutateRCState, onCancel]);

  const handleLearnerCallsChange = async (accepted: boolean) => {
    setError(null);
    try {
      // Through the status cache, so a poll already in flight cannot flip the checkbox back. The
      // refetch afterwards picks up a partner found by opting in.
      await mutateRCState(
        async (current: any) => ({
          ...current,
          learner_calls: await setLearnerCalls(lobbyUuid, accepted),
        }),
        {
          optimisticData: (current: any) => ({
            ...current,
            learner_calls: { available: true, accepted },
          }),
          rollbackOnError: true,
        },
      );
    } catch (_err: any) {
      setError(t('random_calls.lobby_learner_calls_error'));
    }
  };

  const handleCancel = async () => {
    setError(null);
    isManualRejectPending.current = false;
    setStatusAttemptId(null);
    onCancel();
    try {
      if (hasJoinedLobby) {
        await exitLobby(lobbyUuid);
        setHasJoinedLobby(false);
      }
    } catch (_err: any) {
      // Don't show error on cancel - user is intentionally leaving
    }
    mutateRCState();
  };

  const handleAccept = async () => {
    if (!matchData) return;

    setError(null);
    setIsAccepting(true);
    try {
      await acceptMatch(lobbyUuid, matchData.uuid);
      // Continue polling to check if partner also accepted
    } catch (err: any) {
      const errorMessage =
        err?.message || 'Failed to accept match. Please try again.';
      setError(errorMessage);
      setIsAccepting(false);
      setRejectionReason('timeout');
      setLobbyState('rejected');
    }
  };

  const handleReject = async (
    reason: 'user_rejected' | 'timeout' = 'user_rejected',
  ) => {
    if (!matchData) return;

    setError(null);
    isManualRejectPending.current = reason === 'user_rejected';
    let rejectFailed = false;
    try {
      await rejectMatch(lobbyUuid, matchData.uuid);
      // when the user quickly clicks "search again" there might still be stuff in swr chache
      // thus we manually clear it here
      mutateRCState(
        (current: any) =>
          current
            ? {
                ...current,
                matching: null,
              }
            : current,
        { revalidate: true },
      );
    } catch (err: any) {
      rejectFailed = true;
      isManualRejectPending.current = false;
      // @tbscode TODO: if the reject fails cause of timeout it should fail silently
      if (reason !== 'timeout') {
        const errorMessage =
          err?.message || 'Failed to reject match. Please try again.';
        setError(errorMessage);
        return;
      }

      setError(null);
    }

    if (rejectFailed) {
      mutateRCState(
        (current: any) =>
          current
            ? {
                ...current,
                matching: null,
              }
            : current,
        { revalidate: true },
      );
    }

    setRejectionReason(reason);
    setLobbyState('rejected');
    setIsAccepting(false);
    setMatchData(null);
  };

  const handleReturnToLobby = () => {
    setError(null);
    isManualRejectPending.current = false;
    mutateRCState(
      (current: any) =>
        current
          ? {
              ...current,
              matching: null,
            }
          : current,
      { revalidate: true },
    );
    setStatusAttemptId(null);
    setHasJoinedLobby(false);
    setLobbyState('idle');
    setIsAccepting(false);
    setMatchData(null);
    setRejectionReason(null);
  };

  const handleBothAccepted = async (acceptedMatchData?: MatchData) => {
    const currentMatchData = acceptedMatchData ?? matchData;
    if (!currentMatchData) return;

    setError(null);
    try {
      const roomData = await authenticateRoom(lobbyUuid, currentMatchData.uuid);
      const deviceOptions = getDeviceOptions(deviceChoices);
      await useCallTracksStore.getState().acquireTracks(deviceOptions);

      // Set up call connection with room data, including device choices
      connectToCall({
        userId: currentMatchData.partner.id,
        chatId: roomData.chat?.uuid || '',
        randomMatchId: roomData.random_match_id,
        randomLobbyUuid: lobbyUuid,
        tracks: deviceChoices || undefined,
        token: roomData.token,
        e2eeKey: roomData.e2ee_key || undefined,
        livekitServerUrl: roomData.server_url,
        callType: 'random',
        partnerName: currentMatchData.partner.name,
        partnerProfile: currentMatchData.partner.description,
        partnerImage:
          currentMatchData.partner.image_type === 'avatar' ||
          typeof currentMatchData.partner.image !== 'string'
            ? undefined
            : currentMatchData.partner.image,
        audioOptions: deviceOptions.audio,
        videoOptions: deviceOptions.video,
        audioPermissionDenied: audioPermissionError,
        videoPermissionDenied: videoPermissionError,
        postDisconnectRedirect,
      });

      // Navigate to the random call screen for the partner
      navigate(getRandomCallRoute(currentMatchData.partner.id));

      // Close the lobby modal
      onCancel();
    } catch (err: any) {
      const errorMessage = err?.message || t('error.connect_to_call');
      setError(errorMessage);
      // On error, show as rejected
      setRejectionReason('error');
      setLobbyState('rejected');
      setIsAccepting(false);
    }
  };

  const handlePermissionErrorsChange = useCallback(
    (errors: { audio: boolean; video: boolean }) => {
      setAudioPermissionError(errors.audio);
      setVideoPermissionError(errors.video);
    },
    [],
  );

  switch (lobbyState) {
    case 'partner_found':
      if (!matchData)
        return (
          <RandomCallSetup
            onCancel={handleCancel}
            onJoinComplete={handleJoinComplete}
            hasJoinedLobby={hasJoinedLobby}
            activeUsersCount={activeUsersCount}
            liveSupportUrl={liveSupportUrl}
            limitedPartners={limitedPartners}
            onDeviceChoicesChange={setDeviceChoices}
            onPermissionErrorsChange={handlePermissionErrorsChange}
            learnerCalls={statusData?.learner_calls}
            onLearnerCallsChange={handleLearnerCallsChange}
            error={error}
          />
        );
      return (
        <PartnerProposal
          key={matchData.uuid}
          matchData={matchData}
          onAccept={handleAccept}
          onReject={handleReject}
          isAccepting={isAccepting}
          error={error}
          timeoutSeconds={statusData?.match_proposal_timeout ?? 10}
          liveSupportUrl={liveSupportUrl}
        />
      );
    case 'timeout':
      return <LobbyExpiredView onClose={handleCancel} error={error} />;
    case 'rejected':
      return (
        <RejectedView
          onReturnToLobby={handleReturnToLobby}
          reason={rejectionReason}
          error={error}
        />
      );
    default:
      return (
        <RandomCallSetup
          onCancel={handleCancel}
          onJoinComplete={handleJoinComplete}
          hasJoinedLobby={hasJoinedLobby}
          activeUsersCount={activeUsersCount}
          liveSupportUrl={liveSupportUrl}
          limitedPartners={limitedPartners}
          onDeviceChoicesChange={setDeviceChoices}
          onPermissionErrorsChange={handlePermissionErrorsChange}
          learnerCalls={statusData?.learner_calls}
          onLearnerCallsChange={handleLearnerCallsChange}
          error={error}
        />
      );
  }
};

export default RandomCallsLobby;
