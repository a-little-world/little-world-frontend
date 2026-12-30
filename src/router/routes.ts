export const BASE_ROUTE = '/';
export const APP_ROUTE = 'app';
export const RANDOM_CALLS_ROUTE = 'random-calls';
export const COMMUNITY_EVENTS_ROUTE = 'events';
export const FORUMS_ROUTE = 'forum';
export const FORUM_ROOM_ROUTE = 'forum/:roomKey';
export const FORUM_THREAD_ROUTE = 'forum/:roomKey/threads/:threadUuid';
export const OUR_WORLD_ROUTE = 'our-world';
export const SUPPORT_US_ROUTE = 'our-world/support';
export const DONATE_ROUTE = 'our-world/donate';
export const MATERIALS_ROUTE = 'our-world/materials';
export const CALL_ROUTE = 'call/:userId?/';
export const RANDOM_CALL_ROUTE = 'random-call/:userId?/';
export const CALL_SETUP_ROUTE = 'call-setup/:userId?';
export const CHAT_ROUTE = 'chat/:chatId/';
export const MESSAGES_ROUTE = 'chat';
export const NOTIFICATIONS_ROUTE = 'notifications';
export const USER_PROFILE_ROUTE = 'profile/:userId?/';
export const MATCH_OVERVIEW_ROUTE = 'match/:id';
export const PROFILE_ROUTE = 'profile';
export const RESOURCES_ROUTE = 'resources';
export const PARTNERS_ROUTE = 'resources/partners';
export const PARTNER_ROUTE = 'resources/partners/:partnerSlug?/';
export const TRAININGS_ROUTE = 'resources/trainings';
export const TRAINING_ROUTE = 'resources/trainings/:trainingSlug';
export const COURSE_PREVIEW_ROUTE = 'courses/preview/:courseSlug';
/** Learner Advent doors, a Home tab shown only to learners. */
export const ADVENT_DOORS_ROUTE = 'advent';
export const SURVEYS_ROUTE = 'surveys';
export const SURVEY_ROUTE = `${SURVEYS_ROUTE}/:slug`;

export const getCoursePreviewRoute = (slug: string) =>
  getAppRoute(`courses/preview/${slug}`);
export const getSurveyRoute = (slug: string) =>
  getAppRoute(`${SURVEYS_ROUTE}/${slug}`);
export const BEGINNERS_ROUTE = 'resources/beginners';
export const LANGUAGE_RESOURCES_ROUTE = 'resources/german';
export const MY_STORY_ROUTE = 'resources/story';
/** Redirect-only; link to HELP_CONTACT_ROUTE or HELP_FAQS_ROUTE instead. */
export const HELP_ROUTE = 'help';
export const HELP_CONTACT_ROUTE = 'help/contact';
export const HELP_FAQS_ROUTE = 'help/faqs';
export const SETTINGS_ROUTE = 'settings';
export const LOGIN_ROUTE = 'login';
/** Optional second step for accounts with a TOTP second factor; only reached from Login. */
export const TWO_FACTOR_LOGIN_ROUTE = 'login/2fa';
export const SIGN_UP_ROUTE = 'sign-up';
export const ADVENT_LANDING_ROUTE = 'advents-gespraeche';
export const ADVENT_LANDING_PARTNER_ROUTE = 'advents-gespraeche/:partnerSlug';
/** Confirmation mail. The token stays in the URL fragment and is sent by POST. */
export const ADVENT_EMAIL_CONFIRM_ROUTE = 'email-bestaetigen';
/** Access mail (magic link). The token stays in the URL fragment and is sent by POST. */
export const ADVENT_ACCESS_ROUTE = 'zugang';
/** Guest lobby for one external session. The id is that session's lobby uuid. */
/** The old partner-page segment. Only redirects now (`LegacyGuestRedirect`). */
export const ADVENT_LEGACY_GUEST_ROUTE = 'gast';
export const ADVENT_GUEST_AFTER_CALL_ROUTE = 'danach';
export const APP_RANDOM_CALL_AFTER_ROUTE = 'post-call';
export const ADVENT_GUEST_STAY_ROUTE = 'session-ended';
/** A session's partner page, for guests and full accounts who signed up on a landing. */
export const getAdventGuestLobbyRoute = (lobbyId?: string) =>
  `/${ADVENT_LANDING_ROUTE}${lobbyId ? `/${lobbyId}` : ''}`;
export const getAdventGuestAfterCallRoute = (lobbyId: string) =>
  `${getAdventGuestLobbyRoute(lobbyId)}/${ADVENT_GUEST_AFTER_CALL_ROUTE}`;
export const getAdventGuestStayRoute = (lobbyId: string) =>
  `${getAdventGuestLobbyRoute(lobbyId)}/${ADVENT_GUEST_STAY_ROUTE}`;
/** A guest turns their guest account into a full one here, after the session. */
export const ADVENT_GUEST_ACCOUNT_ROUTE = 'konto';
export const getAdventGuestAccountRoute = (lobbyId: string) =>
  `${getAdventGuestLobbyRoute(lobbyId)}/${ADVENT_GUEST_ACCOUNT_ROUTE}`;
export const getAppRandomCallAfterRoute = (lobbyId: string) =>
  getAppRoute(
    `${RANDOM_CALLS_ROUTE}/${lobbyId}/${APP_RANDOM_CALL_AFTER_ROUTE}`,
  );
/** A learner joins an external session here, under the Advent tab. Landing signups use `getAdventGuestLobbyRoute`. */
export const getAppExternalSessionRoute = (lobbyId: string) =>
  getAppRoute(`${ADVENT_DOORS_ROUTE}/${lobbyId}`);

export const CHANGE_EMAIL_ROUTE = 'change-email';
export const VERIFY_EMAIL_ROUTE = 'verify-email';
export const FORGOT_PASSWORD_ROUTE = 'forgot-password';
export const RESET_PASSWORD_ROUTE = 'reset-password/:userId/:token';
export const EDIT_FORM_ROUTE = 'edit';
export const USER_FORM_ROUTE = 'user-form';
export const WP_HOME_ROUTE = 'https://home.little-world.com';
export const TERMS_ROUTE = 'nutzungsbedingungen';
export const PRIVACY_ROUTE = 'datenschutz';
export const EMAIL_PREFERENCES_ROUTE = 'email-preferences/:emailSettingsHash';
export const ONBOARDING_ROUTE = 'onboarding';
export const SELF_ONBOARDING_ROUTE = 'onboarding/walkthrough';

// Public routes must never be a `next` deep-link target: redirecting back to
// them would bounce forever once `next` is always set on the login redirect.
const PUBLIC_NEXT_ROOTS = [
  LOGIN_ROUTE,
  TWO_FACTOR_LOGIN_ROUTE,
  SIGN_UP_ROUTE,
  FORGOT_PASSWORD_ROUTE,
  RESET_PASSWORD_ROUTE.split('/')[0],
  EMAIL_PREFERENCES_ROUTE.split('/')[0],
];

// The origin `next` targets are resolved against. In the browser this is the
// app's real origin; outside one (unit tests) a sentinel is enough because the
// comparison only needs to be self-consistent. `window.location.origin` is
// `"null"` for `file:`/opaque origins (the native WebView), which cannot be
// used as a `URL` base, so treat it as absent.
const getNextBaseOrigin = (): string => {
  const origin =
    typeof window !== 'undefined' ? window.location?.origin : undefined;
  return origin && origin !== 'null' ? origin : 'https://app.little-world.com';
};

/**
 * Validates a `next` deep-link target. Only internal absolute paths are
 * allowed; public routes are rejected to avoid redirect loops.
 *
 * A string prefix check is not sufficient: browsers normalise `\` (and tab,
 * newline and carriage return) to `/` when resolving a URL. Callers read `next`
 * through `URLSearchParams`, which decodes `/%5C` to `\` and `/%09` to a tab,
 * so a crafted `?next=/\evil.com` reaches this function as `/\evil.com` — it
 * starts with a single `/` but resolves to `https://evil.com`. React Router
 * then attempts `history.pushState` and, when that throws for the cross-origin
 * URL, falls back to `window.location.assign`, i.e. a real off-site redirect.
 * Resolving against our own origin and rejecting any mismatching origin closes
 * that bypass, while still accepting same-origin paths such as `/%5C` (which
 * the browser keeps on-site).
 */
export const sanitizeNext = (rawNext?: string | null): string | null => {
  if (!rawNext || !rawNext.startsWith('/')) {
    return null;
  }

  const baseOrigin = getNextBaseOrigin();
  let resolved: URL;
  try {
    resolved = new URL(rawNext, baseOrigin);
  } catch {
    return null;
  }
  if (resolved.origin !== baseOrigin) {
    return null;
  }

  const firstSegment = resolved.pathname.replace(/^\//, '').split('/')[0];

  return PUBLIC_NEXT_ROOTS.includes(firstSegment) ? null : rawNext;
};

// User form specific route slugs
export const USER_FORM_USER_TYPE = 'user-type';
export const USER_FORM_SELF_INFO_1 = 'self-info-1';
export const USER_FORM_INTERESTS = 'interests';
export const USER_FORM_PICTURE = 'picture';
export const USER_FORM_PARTNER_1 = 'partner-1';
export const USER_FORM_AVAILABILITY = 'availability';
export const USER_FORM_NOTIFICATIONS = 'notifications';
export const USER_FORM_CONDITIONS = 'conditions';

// Helper function to generate routes
const getUserFormRoute = (slug: string) => `${USER_FORM_ROUTE}/${slug}`;
export const getHomeRoute = (locale: string, slug: string) =>
  `${WP_HOME_ROUTE}/${locale}/${slug}`;
export const getAppRoute = (slug?: string) =>
  `/${APP_ROUTE}${slug ? `/${slug}` : ''}`;
export const getAppAbsoluteRoute = (slug?: string) =>
  `${window.location.origin}${getAppRoute(slug)}`;
export const getAppSubpageRoute = (parent: string, slug: string) =>
  getAppRoute(`${parent}/${slug}`);
export const getCallRoute = (userId: string) => `/${APP_ROUTE}/call/${userId}`;
export const getRandomCallRoute = (userId: string) =>
  `/${APP_ROUTE}/random-call/${userId}`;
export const getCallSetupRoute = (userId: string) =>
  `/${APP_ROUTE}/call-setup/${userId}`;
export const getMatchOverviewRoute = (matchId: string) =>
  getAppRoute(`match/${matchId}`);
export const getForumRoute = (roomKey: string) =>
  getAppRoute(`${FORUMS_ROUTE}/${encodeURIComponent(roomKey)}`);
export const getForumThreadRoute = (roomKey: string, threadUuid: string) =>
  getAppRoute(
    `${FORUMS_ROUTE}/${encodeURIComponent(roomKey)}/threads/${threadUuid}`,
  );

export const USER_FORM_ROUTES = {
  USER_TYPE: getUserFormRoute(USER_FORM_USER_TYPE),
  SELF_INFO_1: getUserFormRoute(USER_FORM_SELF_INFO_1),
  INTERESTS: getUserFormRoute(USER_FORM_INTERESTS),
  PICTURE: getUserFormRoute(USER_FORM_PICTURE),
  PARTNER_1: getUserFormRoute(USER_FORM_PARTNER_1),
  AVAILABILITY: getUserFormRoute(USER_FORM_AVAILABILITY),
  NOTIFICATIONS: getUserFormRoute(USER_FORM_NOTIFICATIONS),
  CONDITIONS: getUserFormRoute(USER_FORM_CONDITIONS),
};

/** True when pathname is exactly `path` or a nested route under it (e.g. `/app/help/faqs` under `/app/help`). */
export const isActiveRoute = (locationPath: string, path: string) => {
  const appHome = getAppRoute('');

  if (!path || path === appHome) {
    return locationPath === appHome;
  }

  return locationPath === path || locationPath.startsWith(`${path}/`);
};

const COOKIE_BANNER_HIDE_RETRY_INTERVAL_MS = 100;
const COOKIE_BANNER_HIDE_RETRY_TIMEOUT_MS = 10000;

let cookieBannerHideRetryTimer: ReturnType<typeof setInterval> | null = null;

/**
 * Hides the cookie banner in the authenticated app.
 *
 * The banner is injected as an async script on public pages and only defines
 * `window.setCookieBannerHidden` once it loads. A login and SPA navigation can
 * easily win that race (notably on Safari), leaving the banner visible over the
 * app. Remembering the request on `window.__lwCookieBannerHidden` makes the
 * async bundle honor it, and the retry covers a bundle that is not loaded yet.
 */
export const hideCookieBanner = () => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    const win = window as any;
    // eslint-disable-next-line no-underscore-dangle
    win.__lwCookieBannerHidden = true;

    const applyHidden = () => {
      if (typeof win.setCookieBannerHidden === 'function') {
        win.setCookieBannerHidden(true);
        return true;
      }
      return false;
    };

    if (applyHidden() || cookieBannerHideRetryTimer !== null) {
      return;
    }

    const startedAt = Date.now();
    cookieBannerHideRetryTimer = setInterval(() => {
      if (
        applyHidden() ||
        Date.now() - startedAt >= COOKIE_BANNER_HIDE_RETRY_TIMEOUT_MS
      ) {
        if (cookieBannerHideRetryTimer !== null) {
          clearInterval(cookieBannerHideRetryTimer);
          cookieBannerHideRetryTimer = null;
        }
      }
    }, COOKIE_BANNER_HIDE_RETRY_INTERVAL_MS);
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("Coudn't unload cookie banner", e);
  }
};

// should be called when passing from unauthenticated to authenticated state
export const passAuthenticationBoundary = () => {
  hideCookieBanner();
};
