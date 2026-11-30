import { useNavigate } from 'react-router-dom';
import useSWR from 'swr';

import { RANDOM_CALL_LOBBY_ENDPOINT, USER_ENDPOINT } from '../../api/endpoints';
import { USER_TYPES } from '../../constants/index';
import { getAppRoute } from '../../router/routes';
import ContentSelector from './ContentSelector';

export type MainSubpage =
  | 'advent'
  | 'events'
  | 'conversation_partners'
  | 'random_calls'
  | 'onboarding';

interface RandomCallLobby {
  uuid: string;
  name: string;
  status: boolean;
  start_time: string;
  end_time: string;
  active_users_count: number;
}

interface EmptyRandomCallLobbyResponse {
  data: null;
  message: string;
}

const isRandomCallLobby = (
  payload: RandomCallLobby | EmptyRandomCallLobbyResponse | undefined,
): payload is RandomCallLobby => Boolean(payload && 'uuid' in payload);

export const mainSubpageRoute = (page: MainSubpage) =>
  getAppRoute(page !== 'conversation_partners' ? page.replace('_', '-') : '');

/** User and open lobby behind the home tabs. Shared so every page that shows them agrees. */
export function useHomeTabs() {
  const { data: user } = useSWR(USER_ENDPOINT);
  const hasRandomCallsAccess = user?.hasRandomCallsAccess ?? false;
  const isLearner = user?.profile?.user_type === USER_TYPES.learner;
  // Only onboarded learners see the Advent tab and doors and book them. A booked session's own
  // page (/app/advent/<uuid>) stays open to whoever booked it.
  const canUseAdvent = isLearner && Boolean(user?.isOnboarded);
  const { data: lobbyDataResponse } = useSWR<
    RandomCallLobby | EmptyRandomCallLobbyResponse
  >(hasRandomCallsAccess ? RANDOM_CALL_LOBBY_ENDPOINT : null, {
    refreshInterval: 2000,
  });

  return {
    user,
    hasRandomCallsAccess,
    isLearner,
    canUseAdvent,
    lobbyData: isRandomCallLobby(lobbyDataResponse)
      ? lobbyDataResponse
      : undefined,
  };
}

type MainContentSelectorProps = {
  selection: MainSubpage;
  /**
   * A nested page under a tab (an Advent session) keeps that tab highlighted
   * and still clickable, so it returns to the tab itself.
   */
  disableIfSelected?: boolean;
};

function MainContentSelector({
  selection,
  disableIfSelected = true,
}: MainContentSelectorProps) {
  const navigate = useNavigate();
  const { user, hasRandomCallsAccess, canUseAdvent, lobbyData } =
    useHomeTabs();

  const excludedTopics = !hasRandomCallsAccess ? ['random_calls'] : [];
  if (!canUseAdvent) excludedTopics.push('advent');
  excludedTopics.push(
    !user?.isOnboarded ? 'conversation_partners' : 'onboarding',
  );

  return (
    <ContentSelector
      disableIfSelected={disableIfSelected}
      selection={selection}
      setSelection={(next: string) =>
        navigate(mainSubpageRoute(next as MainSubpage))
      }
      use="main"
      getTopicRoute={topic => mainSubpageRoute(topic as MainSubpage)}
      excludeTopics={excludedTopics}
      newTopics={['advent']}
      onlineTopics={lobbyData?.status ? ['random_calls'] : []}
    />
  );
}

export default MainContentSelector;
