import { useEffect, useRef } from 'react';

import {
  CustomThemeProvider,
  GlobalStyles,
  ThemeVariants,
} from '@a-little-world/little-world-design-system';
import {
  createBrowserRouter,
  createHashRouter,
  Navigate,
  Outlet,
  ScrollRestoration,
} from 'react-router-dom';
import useSWR from 'swr';

import { IS_AUTHENTICATED_ENDPOINT } from '../api/endpoints';
import RouterError from '../components/blocks/ErrorView/ErrorView';
import Form from '../components/blocks/Form/Form';
import FormLayout from '../components/blocks/Layout/FormLayout';
import { ToastProvider } from '../components/blocks/Toast';
import Welcome from '../components/blocks/Welcome/Welcome';
import AboutUs from '../components/views/AboutUs/AboutUs';
import ChangeEmail from '../components/views/ChangeEmail';
import EditView from '../components/views/Edit';
import EmailPreferences from '../components/views/EmailPreferences';
import GuestCompleteAccount from '../components/views/ExternalRandomCalls/GuestCompleteAccount';
import GuestSessionEnded from '../components/views/ExternalRandomCalls/GuestSessionEnded';
import ForgotPassword from '../components/views/ForgotPassword';
import ForumRoom from '../components/views/Forum/ForumRoom';
import ForumRooms from '../components/views/Forum/ForumRooms';
import ForumThread from '../components/views/Forum/ForumThread';
import Help from '../components/views/Help';
import Main from '../components/views/Home';
import Login from '../components/views/Login';
import MatchOverview from '../components/views/MatchOverview/MatchOverview';
import Messages from '../components/views/Messages';
import NativeMessageHandler from '../components/views/NativeMessageHandler';
import Notifications from '../components/views/Notifications';
import OnboardingSelection from '../components/views/Onboarding/OnboardingSelection';
import OnboardingWalkthrough from '../components/views/Onboarding/OnboardingWalkthrough';
import PartnerAccess from '../components/views/PartnerLanding/PartnerAccess';
import PartnerEmailConfirm from '../components/views/PartnerLanding/PartnerEmailConfirm';
import PartnerLanding from '../components/views/PartnerLanding/PartnerLanding';
import Profile from '../components/views/Profile';
import AfterRandomCall from '../components/views/RandomCalls/AfterRandomCall';
import ExternalSession from '../components/views/RandomCalls/ExternalSession';
import ResetPassword from '../components/views/ResetPassword';
import Resources from '../components/views/Resources/Resources';
import CoursePreview from '../components/views/Resources/Trainings/CoursePreview';
import Training from '../components/views/Resources/Trainings/Training';
import Settings from '../components/views/Settings';
import SignUp from '../components/views/SignUp';
import SurveyPage from '../components/views/Survey/SurveyPage';
import TwoFactorLogin from '../components/views/TwoFactorLogin';
import VerifyEmail from '../components/views/VerifyEmail';
import VideoCall from '../components/views/VideoCall';
import { STORAGE_KEYS } from '../constants';
import { environment } from '../environment';
import useNotificationStore from '../features/stores/notification';
import FireBase from '../Firebase';
import { registerFirebaseDeviceToken } from '../firebase-util';
import AuthGuard from '../guards/AuthGuard';
import RouteGuard from '../guards/RouteGuard';
import { getLocalStorageItem } from '../helpers/localStorage';
import { retry } from '../helpers/retry';
import useCalEmbed from '../hooks/useCalEmbed';
import { registerInstallation } from '../installation-util';
import WebsocketBridge from '../WebsocketBridge';
import useErrorDebugBridge from '../webview/useErrorDebugBridge';
import { LegacyGuestRedirect, PartnerSlugOrSession } from './AdventRoutes';
import OutletScroll, { SCROLL_ROOT_ID } from './OutletScroll';
import {
  ADVENT_ACCESS_ROUTE,
  ADVENT_DOORS_ROUTE,
  ADVENT_EMAIL_CONFIRM_ROUTE,
  ADVENT_GUEST_ACCOUNT_ROUTE,
  ADVENT_GUEST_AFTER_CALL_ROUTE,
  ADVENT_GUEST_STAY_ROUTE,
  ADVENT_LANDING_ROUTE,
  ADVENT_LEGACY_GUEST_ROUTE,
  APP_RANDOM_CALL_AFTER_ROUTE,
  APP_ROUTE,
  BASE_ROUTE,
  BEGINNERS_ROUTE,
  CALL_ROUTE,
  CALL_SETUP_ROUTE,
  CHANGE_EMAIL_ROUTE,
  CHAT_ROUTE,
  COMMUNITY_EVENTS_ROUTE,
  COURSE_PREVIEW_ROUTE,
  DONATE_ROUTE,
  EDIT_FORM_ROUTE,
  EMAIL_PREFERENCES_ROUTE,
  FORGOT_PASSWORD_ROUTE,
  FORUM_ROOM_ROUTE,
  FORUM_THREAD_ROUTE,
  FORUMS_ROUTE,
  getAppRoute,
  HELP_CONTACT_ROUTE,
  HELP_FAQS_ROUTE,
  HELP_ROUTE,
  LANGUAGE_RESOURCES_ROUTE,
  LOGIN_ROUTE,
  MATCH_OVERVIEW_ROUTE,
  MATERIALS_ROUTE,
  MESSAGES_ROUTE,
  MY_STORY_ROUTE,
  NOTIFICATIONS_ROUTE,
  ONBOARDING_ROUTE,
  OUR_WORLD_ROUTE,
  PARTNER_ROUTE,
  PARTNERS_ROUTE,
  RANDOM_CALL_ROUTE,
  RANDOM_CALLS_ROUTE,
  RESET_PASSWORD_ROUTE,
  RESOURCES_ROUTE,
  SELF_ONBOARDING_ROUTE,
  SETTINGS_ROUTE,
  SIGN_UP_ROUTE,
  SUPPORT_US_ROUTE,
  SURVEY_ROUTE,
  TRAINING_ROUTE,
  TRAININGS_ROUTE,
  TWO_FACTOR_LOGIN_ROUTE,
  USER_FORM_ROUTE,
  USER_PROFILE_ROUTE,
  VERIFY_EMAIL_ROUTE,
} from './routes';

const getInitialTheme = () => {
  const storedTheme = getLocalStorageItem(STORAGE_KEYS.themePreference);
  if (
    storedTheme === ThemeVariants.dark ||
    storedTheme === ThemeVariants.light
  ) {
    return storedTheme;
  }
  return undefined; // Let CustomThemeProvider use its default
};

export const Root = ({
  children,
  restoreScroll = true,
  standalone = false,
}) => {
  useErrorDebugBridge();
  useCalEmbed();

  const { data: isAuthenticated } = useSWR(IS_AUTHENTICATED_ENDPOINT);
  const pushAllowed = useNotificationStore(
    s => s.deviceSupported && s.devicePermissionGranted,
  );
  const installationRef = useRef(undefined);
  const registerDevice =
    !standalone && !environment.isNative && isAuthenticated;

  // installation once per login, cleared on logout so re-auth tries again
  useEffect(() => {
    if (!registerDevice) {
      return undefined;
    }
    const controller = new AbortController();
    installationRef.current = retry(
      registerInstallation,
      controller.signal,
    ).then(
      () => true,
      () => false,
    );
    return () => {
      controller.abort();
      installationRef.current = undefined;
    };
  }, [registerDevice]);

  // permission can be granted after login
  useEffect(() => {
    if (!registerDevice || !pushAllowed) {
      return undefined;
    }
    const controller = new AbortController();
    installationRef.current
      .then(
        installed =>
          installed && retry(registerFirebaseDeviceToken, controller.signal),
      )
      .catch(() => {});
    return () => controller.abort();
  }, [registerDevice, pushAllowed]);

  return (
    <CustomThemeProvider defaultMode={getInitialTheme()}>
      <ToastProvider>
        {!standalone && (
          <AuthGuard>
            <WebsocketBridge />
          </AuthGuard>
        )}
        {!standalone && !environment.isNative && <FireBase />}
        {restoreScroll && <ScrollRestoration />}
        {restoreScroll && <OutletScroll />}
        <GlobalStyles />
        {!standalone && environment.isNative && <NativeMessageHandler />}
        <div id={SCROLL_ROOT_ID}>{children || <Outlet />}</div>
      </ToastProvider>
    </CustomThemeProvider>
  );
};

const adventLandingRoute = {
  path: ADVENT_LANDING_ROUTE,
  element: <Outlet />,
  errorElement: <RouterError Layout={null} />,
  children: [
    { index: true, element: <PartnerLanding /> },
    {
      path: `:lobbyId/${ADVENT_GUEST_AFTER_CALL_ROUTE}`,
      element: <AfterRandomCall flow="advent" />,
    },
    {
      path: `:lobbyId/${ADVENT_GUEST_STAY_ROUTE}`,
      element: <GuestSessionEnded />,
    },
    {
      path: `:lobbyId/${ADVENT_GUEST_ACCOUNT_ROUTE}`,
      element: (
        <FormLayout>
          <GuestCompleteAccount />
        </FormLayout>
      ),
    },
    {
      path: `${ADVENT_LEGACY_GUEST_ROUTE}/*`,
      element: <LegacyGuestRedirect />,
    },
    { path: ADVENT_EMAIL_CONFIRM_ROUTE, element: <PartnerEmailConfirm /> },
    { path: ADVENT_ACCESS_ROUTE, element: <PartnerAccess /> },
    // A landing, or a session's partner page when the segment is its lobby uuid.
    { path: ':partnerSlug', element: <PartnerSlugOrSession /> },
  ],
};

export function getWebRouter() {
  const ROOT_ROUTES = [
    // Unguarded — accessible regardless of auth state
    adventLandingRoute,
    {
      path: EMAIL_PREFERENCES_ROUTE,
      element: (
        <FormLayout>
          <EmailPreferences />
        </FormLayout>
      ),
      errorElement: <RouterError Layout={FormLayout} />,
    },

    // Public routes — redirect to /app if already authenticated
    {
      element: <RouteGuard authRequired={false} Layout={FormLayout} />,
      errorElement: <RouterError Layout={FormLayout} />,
      children: [
        { path: LOGIN_ROUTE, element: <Login /> },
        { path: TWO_FACTOR_LOGIN_ROUTE, element: <TwoFactorLogin /> },
        { path: SIGN_UP_ROUTE, element: <SignUp /> },
        { path: FORGOT_PASSWORD_ROUTE, element: <ForgotPassword /> },
        { path: RESET_PASSWORD_ROUTE, element: <ResetPassword /> },
      ],
    },

    // Protected + FormLayout
    {
      element: <RouteGuard Layout={FormLayout} />,
      errorElement: <RouterError Layout={FormLayout} />,
      children: [
        { path: getAppRoute(VERIFY_EMAIL_ROUTE), element: <VerifyEmail /> },
        { path: getAppRoute(CHANGE_EMAIL_ROUTE), element: <ChangeEmail /> },
        {
          path: getAppRoute(ONBOARDING_ROUTE),
          element: <OnboardingSelection />,
        },
        {
          path: getAppRoute(SELF_ONBOARDING_ROUTE),
          element: <OnboardingWalkthrough />,
        },
        {
          path: USER_FORM_ROUTE,
          children: [
            { path: '', element: <Welcome /> },
            { path: ':slug', element: <Form /> },
          ],
        },
        {
          path: getAppRoute(USER_FORM_ROUTE),
          children: [
            { path: '', element: <Welcome /> },
            { path: ':slug', element: <Form /> },
          ],
        },
        { path: getAppRoute(SURVEY_ROUTE), element: <SurveyPage /> },
      ],
    },

    // Protected + no layout
    {
      element: <RouteGuard Layout={null} />,
      children: [
        { path: getAppRoute(CALL_ROUTE), element: <VideoCall /> },
        { path: getAppRoute(RANDOM_CALL_ROUTE), element: <VideoCall /> },
        {
          path: getAppRoute(
            `${RANDOM_CALLS_ROUTE}/:lobbyId/${APP_RANDOM_CALL_AFTER_ROUTE}`,
          ),
          element: <AfterRandomCall />,
        },
      ],
    },

    // Protected + FullAppLayout
    {
      element: <RouteGuard />,
      errorElement: <RouterError />,
      children: [
        { path: APP_ROUTE, element: <Main /> },
        { path: getAppRoute(FORUMS_ROUTE), element: <ForumRooms /> },
        { path: getAppRoute(FORUM_ROOM_ROUTE), element: <ForumRoom /> },
        { path: getAppRoute(FORUM_THREAD_ROUTE), element: <ForumThread /> },
        { path: `${APP_ROUTE}/:id`, element: <RouterError /> },
        {
          path: getAppRoute(EDIT_FORM_ROUTE),
          children: [{ path: ':slug', element: <EditView /> }],
        },
        { path: getAppRoute(CALL_SETUP_ROUTE), element: <Main /> },
        { path: getAppRoute(COMMUNITY_EVENTS_ROUTE), element: <Main /> },
        { path: getAppRoute(ADVENT_DOORS_ROUTE), element: <Main /> },
        {
          path: getAppRoute(`${ADVENT_DOORS_ROUTE}/:lobbyId`),
          element: <ExternalSession />,
        },
        { path: getAppRoute(COURSE_PREVIEW_ROUTE), element: <CoursePreview /> },
        { path: getAppRoute(RANDOM_CALLS_ROUTE), element: <Main /> },
        { path: getAppRoute(CHAT_ROUTE), element: <Messages /> },
        { path: getAppRoute(OUR_WORLD_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(SUPPORT_US_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(DONATE_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(MATERIALS_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(TRAINING_ROUTE), element: <Training /> },
        { path: getAppRoute(RESOURCES_ROUTE), element: <Resources /> },
        { path: getAppRoute(TRAININGS_ROUTE), element: <Resources /> },
        { path: getAppRoute(BEGINNERS_ROUTE), element: <Resources /> },
        { path: getAppRoute(LANGUAGE_RESOURCES_ROUTE), element: <Resources /> },
        { path: getAppRoute(MY_STORY_ROUTE), element: <Resources /> },
        { path: getAppRoute(PARTNERS_ROUTE), element: <Resources /> },
        { path: getAppRoute(PARTNER_ROUTE), element: <Resources /> },
        { path: getAppRoute(MESSAGES_ROUTE), element: <Messages /> },
        { path: getAppRoute(NOTIFICATIONS_ROUTE), element: <Notifications /> },
        { path: getAppRoute(USER_PROFILE_ROUTE), element: <Profile /> },
        {
          // Legacy / bookmarked `/app/help` → default help subpage (no standalone help index).
          path: getAppRoute(HELP_ROUTE),
          element: <Navigate to={getAppRoute(HELP_CONTACT_ROUTE)} replace />,
        },
        { path: getAppRoute(HELP_CONTACT_ROUTE), element: <Help /> },
        { path: getAppRoute(HELP_FAQS_ROUTE), element: <Help /> },
        { path: getAppRoute(SETTINGS_ROUTE), element: <Settings /> },
        { path: getAppRoute(MATCH_OVERVIEW_ROUTE), element: <MatchOverview /> },
      ],
    },
  ];

  const router = createBrowserRouter(
    [
      {
        path: BASE_ROUTE,
        element: <Root />,
        children: ROOT_ROUTES,
        errorElement: (
          <Root>
            <RouterError />
          </Root>
        ),
      },
    ],
    { basename: '/' },
  );
  return router;
}

export function getNativeRouter() {
  const ROOT_ROUTES = [
    // Unguarded — accessible regardless of auth state
    adventLandingRoute,
    {
      path: EMAIL_PREFERENCES_ROUTE,
      element: (
        <FormLayout>
          <EmailPreferences />
        </FormLayout>
      ),
      errorElement: <RouterError Layout={FormLayout} />,
    },

    // Public routes — redirect to /app if already authenticated
    {
      element: <RouteGuard authRequired={false} Layout={FormLayout} />,
      errorElement: <RouterError Layout={FormLayout} />,
      children: [
        { path: LOGIN_ROUTE, element: <Login /> },
        { path: TWO_FACTOR_LOGIN_ROUTE, element: <TwoFactorLogin /> },
        { path: '', element: <Login /> },
        { path: '/', element: <Login /> },
        { path: SIGN_UP_ROUTE, element: <SignUp /> },
        { path: FORGOT_PASSWORD_ROUTE, element: <ForgotPassword /> },
        { path: RESET_PASSWORD_ROUTE, element: <ResetPassword /> },
      ],
    },

    // Protected + FormLayout
    {
      element: <RouteGuard Layout={FormLayout} />,
      errorElement: <RouterError Layout={FormLayout} />,
      children: [
        { path: getAppRoute(VERIFY_EMAIL_ROUTE), element: <VerifyEmail /> },
        { path: getAppRoute(CHANGE_EMAIL_ROUTE), element: <ChangeEmail /> },
        {
          path: getAppRoute(ONBOARDING_ROUTE),
          element: <OnboardingSelection />,
        },
        {
          path: getAppRoute(SELF_ONBOARDING_ROUTE),
          element: <OnboardingWalkthrough />,
        },
        {
          path: getAppRoute(USER_FORM_ROUTE),
          children: [
            { path: '', element: <Welcome /> },
            { path: ':slug', element: <Form /> },
          ],
        },
        { path: getAppRoute(SURVEY_ROUTE), element: <SurveyPage /> },
      ],
    },

    // Protected + no layout
    {
      element: <RouteGuard Layout={null} />,
      children: [
        { path: getAppRoute(CALL_ROUTE), element: <VideoCall /> },
        { path: getAppRoute(RANDOM_CALL_ROUTE), element: <VideoCall /> },
        {
          path: getAppRoute(
            `${RANDOM_CALLS_ROUTE}/:lobbyId/${APP_RANDOM_CALL_AFTER_ROUTE}`,
          ),
          element: <AfterRandomCall />,
        },
      ],
    },

    // Protected + FullAppLayout
    {
      element: <RouteGuard />,
      errorElement: <RouterError />,
      children: [
        { path: APP_ROUTE, element: <Main /> },
        { path: getAppRoute(FORUMS_ROUTE), element: <ForumRooms /> },
        { path: getAppRoute(FORUM_ROOM_ROUTE), element: <ForumRoom /> },
        { path: getAppRoute(FORUM_THREAD_ROUTE), element: <ForumThread /> },
        {
          path: getAppRoute(EDIT_FORM_ROUTE),
          children: [{ path: ':slug', element: <EditView /> }],
        },
        { path: getAppRoute(CALL_SETUP_ROUTE), element: <Main /> },
        { path: getAppRoute(COMMUNITY_EVENTS_ROUTE), element: <Main /> },
        { path: getAppRoute(ADVENT_DOORS_ROUTE), element: <Main /> },
        {
          path: getAppRoute(`${ADVENT_DOORS_ROUTE}/:lobbyId`),
          element: <ExternalSession />,
        },
        { path: getAppRoute(COURSE_PREVIEW_ROUTE), element: <CoursePreview /> },
        { path: getAppRoute(RANDOM_CALLS_ROUTE), element: <Main /> },
        { path: getAppRoute(CHAT_ROUTE), element: <Messages /> },
        { path: getAppRoute(OUR_WORLD_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(SUPPORT_US_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(DONATE_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(MATERIALS_ROUTE), element: <AboutUs /> },
        { path: getAppRoute(TRAINING_ROUTE), element: <Training /> },
        { path: getAppRoute(RESOURCES_ROUTE), element: <Resources /> },
        { path: getAppRoute(TRAININGS_ROUTE), element: <Resources /> },
        { path: getAppRoute(BEGINNERS_ROUTE), element: <Resources /> },
        { path: getAppRoute(LANGUAGE_RESOURCES_ROUTE), element: <Resources /> },
        { path: getAppRoute(MY_STORY_ROUTE), element: <Resources /> },
        { path: getAppRoute(PARTNERS_ROUTE), element: <Resources /> },
        { path: getAppRoute(PARTNER_ROUTE), element: <Resources /> },
        { path: getAppRoute(MESSAGES_ROUTE), element: <Messages /> },
        { path: getAppRoute(NOTIFICATIONS_ROUTE), element: <Notifications /> },
        { path: getAppRoute(USER_PROFILE_ROUTE), element: <Profile /> },
        {
          // Legacy / bookmarked `/app/help` → default help subpage (no standalone help index).
          path: getAppRoute(HELP_ROUTE),
          element: <Navigate to={getAppRoute(HELP_CONTACT_ROUTE)} replace />,
        },
        { path: getAppRoute(HELP_CONTACT_ROUTE), element: <Help /> },
        { path: getAppRoute(HELP_FAQS_ROUTE), element: <Help /> },
        { path: getAppRoute(SETTINGS_ROUTE), element: <Settings /> },
        { path: getAppRoute(MATCH_OVERVIEW_ROUTE), element: <MatchOverview /> },
      ],
    },

    { path: '*', element: <Navigate to="/" replace /> },
  ];

  const router = createHashRouter(
    [
      {
        path: '',
        element: <Root />,
        children: ROOT_ROUTES,
        errorElement: (
          <Root>
            <RouterError />
          </Root>
        ),
      },
    ],
    { basename: '' },
  );
  return router;
}

export default getWebRouter;
