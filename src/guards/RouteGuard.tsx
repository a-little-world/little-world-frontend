import { ComponentType } from 'react';

import { Navigate, Outlet, useLocation } from 'react-router-dom';
import useSWR from 'swr';

import { IS_AUTHENTICATED_ENDPOINT, USER_ENDPOINT } from '../api/endpoints';
import { TokenStatus } from '../api/types';
import { FullAppLayout } from '../components/blocks/Layout/AppLayout';
import { environment } from '../environment';
// import LoadingScreen from '../components/atoms/LoadingScreen';
import useNativeStore from '../features/stores/nativeStore';
import {
  CHANGE_EMAIL_ROUTE,
  getAppRoute,
  LOGIN_ROUTE,
  sanitizeNext,
  USER_FORM_ROUTE,
  VERIFY_EMAIL_ROUTE,
} from '../router/routes';

interface Props {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  Layout?: ComponentType<any> | null;
  authRequired?: boolean;
}

function RouteGuard({ Layout = FullAppLayout, authRequired = true }: Props) {
  const { isReady, tokenState } = useNativeStore();
  const { pathname, search } = useLocation();
  // only internal absolute paths, never public routes
  const nextParam = sanitizeNext(new URLSearchParams(search).get('next'));
  const { data: isAuthenticated, error: authError } = useSWR(
    IS_AUTHENTICATED_ENDPOINT,
  );
  const { data: user, error: userError } = useSWR(
    isAuthenticated ? USER_ENDPOINT : null,
  );

  // Use "value not yet known" (=== undefined) rather than SWR's isLoading:
  // isLoading only clears when a fetch completes, so a fetch started while
  // paused stays "loading" forever even after an optimistic mutate sets the
  // value, which stranded post-login redirects.
  //
  // Only 401/403 is an answer: the magic link's takeover signs the old tab out with a 401
  // `signed_in_elsewhere` on /api/user. A 500 or a network blip is not "signed out" - treating
  // it as one bounced a signed-in user to login, which then saw the same error and showed the
  // form until SWR retried. Keep waiting on those.
  const authRejected = authError?.status === 401 || authError?.status === 403;
  const userRejected = userError?.status === 401 || userError?.status === 403;
  const authUndetermined = isAuthenticated === undefined && !authRejected;
  const userUndetermined =
    !!isAuthenticated && user === undefined && !userRejected;

  const nativeAuthUndetermined =
    environment.isNative &&
    (tokenState?.isRefreshing || tokenState?.status === undefined);
  const nativeTokenError =
    environment.isNative && tokenState?.status === TokenStatus.ERROR;

  const withNext = (route: string) =>
    nextParam ? `${route}?next=${encodeURIComponent(nextParam)}` : route;

  const pageContent = Layout ? (
    <Layout>
      <Outlet />
    </Layout>
  ) : (
    <Outlet />
  );

  if (
    !isReady ||
    authUndetermined ||
    userUndetermined ||
    nativeAuthUndetermined ||
    nativeTokenError
  ) {
    return pageContent;
  }

  if (authRequired && !user) {
    const sessionExpired = tokenState?.status === TokenStatus.EXPIRED;
    const params = new URLSearchParams();
    if (sessionExpired) {
      params.set('sessionExpired', 'true');
    }
    // Always preserve where the user wanted to go (web deep links and native
    // session expiry alike). Prefer an incoming `next` over the current route.
    const nextTarget = nextParam ?? sanitizeNext(`${pathname}${search}`);
    if (nextTarget) {
      params.set('next', nextTarget);
    }
    const query = params.toString();

    return (
      <Navigate to={`/${LOGIN_ROUTE}${query ? `?${query}` : ''}`} replace />
    );
  }

  // Unverified email -> verify-email (change-email is also allowed)
  if (
    authRequired &&
    user &&
    !user.emailVerified &&
    pathname !== getAppRoute(VERIFY_EMAIL_ROUTE) &&
    pathname !== getAppRoute(CHANGE_EMAIL_ROUTE)
  ) {
    return <Navigate to={withNext(getAppRoute(VERIFY_EMAIL_ROUTE))} replace />;
  }

  // Verified email but user form not completed -> user-form
  if (
    authRequired &&
    user &&
    user.emailVerified &&
    !user.userFormCompleted &&
    !pathname.startsWith(getAppRoute(USER_FORM_ROUTE))
  ) {
    return <Navigate to={withNext(getAppRoute(USER_FORM_ROUTE))} replace />;
  }

  if (!authRequired && user) {
    return <Navigate to={nextParam || getAppRoute()} replace />;
  }

  return pageContent;
}

export default RouteGuard;
