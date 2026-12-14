import { useEffect, useState } from 'react';

import { useLocation, useNavigate, useParams } from 'react-router-dom';
import styled, { css } from 'styled-components';
import useSWR, { mutate } from 'swr';

import { getMatchEndpoint } from '../../api/endpoints';
import { updateMatchData } from '../../api/matches';
import CustomPagination from '../../CustomPagination';
import { useCallSetupStore } from '../../features/stores/index';
import useSystemModalBlocker from '../../hooks/useSystemModalBlocker';
import {
  ADVENT_DOORS_ROUTE,
  COMMUNITY_EVENTS_ROUTE,
  getAppRoute,
  RANDOM_CALLS_ROUTE,
} from '../../router/routes';
import Modal from '../atoms/Modal';
import AdventDoorPanel from '../blocks/AdventDoors/AdventDoorPanel';
import UpdateSearchStateCard from '../blocks/Cards/UpdateSearchStateCard';
import CommsBanner from '../blocks/CommsBanner';
import CommunityEvents from '../blocks/CommunityEvents/CommunityEvent';
import MainContentSelector, {
  useHomeTabs,
  type MainSubpage,
} from '../blocks/MainContentSelector';
import NotificationPanel from '../blocks/NotificationPanel';
import OnboardingReminderModal from '../blocks/Onboarding/OnboardingReminderModal';
import PartnerProfiles from '../blocks/PartnerProfiles';
import RandomCalls from './RandomCalls/RandomCalls';

const Home = styled.div`
  display: flex;
  align-items: flex-start;
  flex-direction: column;
  width: 100%;
  padding: ${({ theme }) => theme.spacing.small};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      flex-direction: row;
      gap: ${theme.spacing.medium};
      padding: 0;
    }
  `};
`;

const PAGE_ITEMS = 10;

function Main() {
  // for the case /call-setup/:userId?/
  const { userId } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const callSetup = useCallSetupStore();

  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [showCancelSearching, setShowCancelSearching] = useState(false);
  const [onboardingReminderRequested, setOnboardingReminderRequested] =
    useState(false);
  useSystemModalBlocker(showCancelSearching, 'home-cancel-searching');

  const handlePageChange = async (page: number) => {
    updateMatchData({
      page,
      pageItems: PAGE_ITEMS,
      onError: error => console.error(error),
      onSuccess: _data => {
        setCurrentPage(page);
        mutate(getMatchEndpoint(page));
        window.scrollTo(0, 0);
      },
    });
  };

  const { data: matches } = useSWR(getMatchEndpoint(currentPage));
  const { user, hasRandomCallsAccess, canUseAdvent, lobbyData } = useHomeTabs();
  useEffect(() => {
    const totalItems =
      (matches?.confirmed?.results_total ?? 1) +
      (matches?.support?.results_total ?? 1);
    const totalPage = totalItems / PAGE_ITEMS;

    setTotalPages(Math.ceil(totalPage) || 1);
  }, [matches]);

  useEffect(() => {
    if (userId) {
      callSetup.initCallSetup({ userId });
    }
  }, [userId]);

  const getSubpage = (): MainSubpage => {
    if (location.pathname === getAppRoute(COMMUNITY_EVENTS_ROUTE)) {
      return 'events';
    }
    if (location.pathname === getAppRoute(ADVENT_DOORS_ROUTE)) {
      return 'advent';
    }
    if (location.pathname === getAppRoute(RANDOM_CALLS_ROUTE)) {
      return 'random_calls';
    }
    return user?.isOnboarded ? 'conversation_partners' : 'onboarding';
  };

  const subpage = getSubpage();

  useEffect(() => {
    // Redirect away from random_calls route if user doesn't have access
    if (subpage === 'random_calls' && !hasRandomCallsAccess) {
      navigate(getAppRoute(''));
    }
  }, [subpage, hasRandomCallsAccess, navigate]);

  useEffect(() => {
    // Wait for the user so a learner is not redirected while it loads.
    if (subpage === 'advent' && user && !canUseAdvent) {
      navigate(getAppRoute(''));
    }
  }, [subpage, user, canUseAdvent, navigate]);

  const onPageChange = (page: number) => {
    handlePageChange(page);
  };

  return (
    <>
      <MainContentSelector selection={subpage} />
      {subpage !== 'random_calls' && subpage !== 'advent' && <CommsBanner />}
      {subpage === 'events' && <CommunityEvents />}
      {subpage === 'advent' && canUseAdvent && <AdventDoorPanel />}
      {subpage === 'random_calls' && hasRandomCallsAccess && (
        <RandomCalls lobbyData={lobbyData} />
      )}
      {(subpage === 'conversation_partners' || subpage === 'onboarding') && (
        <>
          <Home>
            <PartnerProfiles
              currentPage={currentPage}
              setShowCancel={setShowCancelSearching}
              onUpdateOnboardingReminder={() =>
                setOnboardingReminderRequested(true)
              }
              totalPaginations={totalPages}
            />
            <NotificationPanel />
          </Home>
          {totalPages > 1 && (
            <CustomPagination
              totalPages={totalPages}
              currentPage={currentPage}
              onPageChange={onPageChange}
            />
          )}
        </>
      )}
      <OnboardingReminderModal
        requested={onboardingReminderRequested}
        onClose={() => setOnboardingReminderRequested(false)}
      />
      {showCancelSearching && (
        <Modal
          open={showCancelSearching}
          onClose={() => setShowCancelSearching(false)}
        >
          <UpdateSearchStateCard
            onClose={() => setShowCancelSearching(false)}
          />
        </Modal>
      )}
    </>
  );
}

export default Main;
