import { useEffect, useState } from 'react';

import {
  Loading,
  LoadingSizes,
  Text,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import {
  Navigate,
  useLocation,
  useNavigate,
  useParams,
} from 'react-router-dom';
import useSWR from 'swr';

import { getRandomCallLobbyEndpoint } from '../../../api/endpoints';
import { exitLobby } from '../../../api/randomCalls';
import useSystemModalBlocker from '../../../hooks/useSystemModalBlocker';
import {
  getAdventGuestLobbyRoute,
  getAppRandomCallAfterRoute,
} from '../../../router/routes';
import Modal from '../../atoms/Modal';
import MainContentSelector from '../../blocks/MainContentSelector';
import RandomCallsLobby from '../../blocks/RandomCalls/RandomCallsLobby';
import { RandomCallLobbyDetails } from '../ExternalRandomCalls/guestSession';
import LobbyCard from '../ExternalRandomCalls/LobbyCard';
import { PARTNER_EVENT_TIME_ZONE } from '../PartnerLanding/constants';
import {
  CardColumn,
  Page,
  SessionInstructions,
  StatusPane,
} from './ExternalSession.styles';
import { randomCallInstructions } from './RandomCalls';

const ExternalSession = () => {
  const { t } = useTranslation();
  const { lobbyId } = useParams<{ lobbyId: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const {
    data: lobby,
    error,
    isLoading,
  } = useSWR<RandomCallLobbyDetails>(
    lobbyId ? getRandomCallLobbyEndpoint(lobbyId) : null,
  );
  const [lobbyOpen, setLobbyOpen] = useState(false);
  const [lobbySessionKey, setLobbySessionKey] = useState(0);

  const startsAt = lobby?.start_time ? new Date(lobby.start_time) : null;
  const endsAt = lobby?.end_time ? new Date(lobby.end_time) : null;
  const sessionReady = Boolean(
    !isLoading && !error && lobby && startsAt && endsAt,
  );

  // The modal only renders for a ready session, so only a ready session blocks system modals.
  useSystemModalBlocker(lobbyOpen && sessionReady, 'external-session');

  // "Back to the lobby" on the post-call screen arrives with this flag. Wait for the lobby, and
  // open it only if the session is available; either way the flag is consumed.
  useEffect(() => {
    const state = location.state as { openLobby?: boolean } | null;
    if (!state?.openLobby || isLoading) return;
    // A landing signup is being redirected to the partner page; don't navigate over that.
    if (lobby?.join_surface === 'landing') return;
    if (sessionReady) {
      setLobbySessionKey(current => current + 1);
      setLobbyOpen(true);
    }
    navigate(location.pathname, { replace: true, state: null });
  }, [
    location.pathname,
    location.state,
    navigate,
    isLoading,
    sessionReady,
    lobby?.join_surface,
  ]);

  const openLobby = () => {
    setLobbySessionKey(current => current + 1);
    setLobbyOpen(true);
  };

  const onCloseLobby = async () => {
    setLobbyOpen(false);
    if (!lobby?.uuid) return;
    try {
      await exitLobby(lobby.uuid);
    } catch {
      // Leaving before a join is recorded is expected.
    }
  };

  // A landing signup belongs on the partner page, including a learner who confirmed one.
  if (lobby?.join_surface === 'landing') {
    return <Navigate to={getAdventGuestLobbyRoute(lobby.uuid)} replace />;
  }

  return (
    <>
      <MainContentSelector selection="advent" disableIfSelected={false} />
      {isLoading && (
        <StatusPane>
          <Loading size={LoadingSizes.Medium} />
        </StatusPane>
      )}
      {!isLoading && !sessionReady && (
        <StatusPane>
          <Text>{t('external_random_calls.unavailable')}</Text>
        </StatusPane>
      )}
      {sessionReady && lobby && startsAt && endsAt && (
        <Page>
          <Modal
            open={lobbyOpen}
            onClose={onCloseLobby}
            closeOnBackdropClick={false}
            label={t('random_calls.lobby_title')}
          >
            <RandomCallsLobby
              key={`${lobby.uuid}-${lobbySessionKey}`}
              lobbyUuid={lobby.uuid}
              onCancel={onCloseLobby}
              activeUsersCount={lobby.active_users_count}
              limitedPartners
              exitPath={
                lobbyId ? getAppRandomCallAfterRoute(lobbyId) : undefined
              }
            />
          </Modal>
          <CardColumn>
            <LobbyCard
              isGuest={false}
              startsAt={startsAt}
              endsAt={endsAt}
              timeZone={PARTNER_EVENT_TIME_ZONE}
              limitedPartners
              onStart={openLobby}
            />
          </CardColumn>
          <SessionInstructions
            title={t('random_calls.instructions_title')}
            items={randomCallInstructions}
          />
        </Page>
      )}
    </>
  );
};

export default ExternalSession;
