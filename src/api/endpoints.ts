export const USER_ENDPOINT = '/api/user';
export const IS_AUTHENTICATED_ENDPOINT = '/api/user/authenticated';
export const COMMUNITY_EVENTS_ENDPOINT = '/api/community';
export const PENDING_SURVEY_ENDPOINT = '/api/surveys/pending';
export const RANDOM_CALL_HISTORY_ENDPOINT = '/api/random_calls/user/history';
export const RANDOM_CALL_LOBBY_ENDPOINT =
  '/api/random_calls/lobby/default/active_or_upcoming';
export const UPCOMING_LOBBIES_ENDPOINT =
  '/api/random_calls/upcoming?name=default';
export const apiOptions = '#api_options';
export const API_OPTIONS_ENDPOINT = '/api/api_options';
export const FIREBASE_ENDPOINT = '/api/firebase';
export const MATCHES_ENDPOINT = '/api/matches';
export const getMatchOverviewEndpoint = (matchUuid: string) =>
  `/api/matches/${matchUuid}/overview`;
export const ACTIVE_CALL_ROOMS_ENDPOINT = '/api/call_rooms';
export const NOTIFICATIONS_ENDPOINT = '/api/notifications';
export const UNREAD_NOTIFICATIONS_ENDPOINT = '/api/notifications?filter=unread';
export const CHATS_ENDPOINT = '/api/chats/?page_size=20';
export const CHATS_ENDPOINT_SEPERATE =
  '/api/chats/?page_size=20&pagination=true';
export const API_TRANSLATIONS_ENDPOINT = '/api/translations';

export const getChatEndpoint = (chatId: string) => `/api/chats/${chatId}/`;
export const getChatMessagesEndpoint = (chatId: string, page: number) =>
  `/api/messages/${chatId}/?page=${page}&page_size=20`;
export const getCommunityEventsEndpoint = (page: number, pageSize = 15) =>
  `/api/community?page=${page}&page_size=${pageSize}`;
export const getMatchEndpoint = (page: number) =>
  `/api/matches?page=${page}&page_size=10`;
export const getQuestionsEndpoint = (archived: boolean) =>
  `/api/user/question_cards/?archived=${archived}&category=all`;
export const E2EE_WORKER_ENDPOINT = '/api/video/e2ee_worker.js';

export const ADVENT_DOORS_ENDPOINT = '/api/advent/doors/';
export const PARTNER_REGISTER_ENDPOINT = '/api/partner/register/';
export const PARTNER_LANDING_ENDPOINT = '/api/partner/';

export const getRandomCallLobbyEndpoint = (lobbyId: string) =>
  `/api/random_calls/lobby/${lobbyId}/`;

export const getPartnerLandingEndpoint = (slug?: string) =>
  slug ? `/api/partner/${slug}/` : PARTNER_LANDING_ENDPOINT;
export const getPartnerRegisterEndpoint = (slug?: string) =>
  slug ? `/api/partner/${slug}/register/` : PARTNER_REGISTER_ENDPOINT;
export const PARTNER_VERIFY_ENDPOINT = '/api/partner/verify/';
export const PARTNER_ACCESS_ENDPOINT = '/api/partner/access/';
export const PARTNER_GUEST_NAME_ENDPOINT = '/api/partner/guest-name/';
export const PARTNER_COMPLETE_ACCOUNT_ENDPOINT =
  '/api/partner/complete-account/';
export const SNOOZE_UPDATE_PROMPTS_ENDPOINT = '/api/updates/snooze';
