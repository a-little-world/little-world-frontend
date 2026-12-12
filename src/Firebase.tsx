import { useEffect, useMemo, useRef } from 'react';

import {
  getMessaging,
  isSupported,
  onMessage,
  Unsubscribe,
} from '@firebase/messaging';
import { useTranslation } from 'react-i18next';
import { useLocation, useNavigate } from 'react-router-dom';
import useSWR from 'swr';

import { IS_AUTHENTICATED_ENDPOINT, USER_ENDPOINT } from './api/endpoints';
import useNotificationStore from './features/stores/notification';
import { enableFirebase } from './firebase-util';
import {
  handleNotificationClicked,
  showNotificationToast,
} from './hooks/useNotificationHandler';
import useToast from './hooks/useToast';
import {
  ADVENT_LANDING_ROUTE,
  getAppRoute,
  isActiveRoute,
  NOTIFICATION_SETTINGS_ROUTE,
} from './router/routes';

const SHOW_NOTIFICATION_PERMISSION_TOAST_KEY =
  'notification-permission-show-toast';

function FireBase() {
  const { data: userData } = useSWR(USER_ENDPOINT, {
    revalidateOnMount: false,
    revalidateOnFocus: false,
  });
  const { data: isAuthenticated } = useSWR<boolean>(IS_AUTHENTICATED_ENDPOINT);

  const unsubscribeRef = useRef<Unsubscribe | undefined>(undefined);

  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { t } = useTranslation();
  // External partners, guests included, never use in-app notification settings.
  // A guest who continues into the call is still `isTemporary` and stays off this toast.
  const suppressNotificationToast =
    isActiveRoute(pathname, `/${ADVENT_LANDING_ROUTE}`) ||
    Boolean(userData?.isTemporary);

  // handle desktop notification navigation in-app to prevent reloads
  useEffect(() => {
    const handleServiceWorkerMessage = (event: MessageEvent) => {
      const { type, path } = event.data ?? {};
      if (type !== 'NAVIGATE' || path === window.location.pathname) {
        return;
      }
      handleNotificationClicked({ data: { path } }, navigate);
    };

    navigator.serviceWorker?.addEventListener(
      'message',
      handleServiceWorkerMessage,
    );
    return () =>
      navigator.serviceWorker?.removeEventListener(
        'message',
        handleServiceWorkerMessage,
      );
  }, [navigate]);

  const deviceSupported = useNotificationStore(s => s.deviceSupported);
  const devicePermissionSet = useNotificationStore(s => s.devicePermissionSet);
  const devicePermissionGranted = useNotificationStore(
    s => s.devicePermissionGranted,
  );
  const setDeviceSupported = useNotificationStore(s => s.setDeviceSupported);
  const setDevicePermissionSet = useNotificationStore(
    s => s.setDevicePermissionSet,
  );
  const setDevicePermissionGranted = useNotificationStore(
    s => s.setDevicePermissionGranted,
  );

  const permissionStatus = globalThis.Notification?.permission;
  useEffect(() => {
    setDevicePermissionSet(
      permissionStatus !== undefined && permissionStatus !== 'default',
    );
    setDevicePermissionGranted(permissionStatus === 'granted');
    isSupported().then(setDeviceSupported);
  }, [
    permissionStatus,
    setDevicePermissionSet,
    setDevicePermissionGranted,
    setDeviceSupported,
  ]);

  const showNotificationPermissionToast = useMemo(
    () => localStorage.getItem(SHOW_NOTIFICATION_PERMISSION_TOAST_KEY) === null,
    [],
  );

  const toastShownRef = useRef(false);

  // Show one-time toast when browser has not granted notification
  // permission yet
  useEffect(() => {
    if (
      suppressNotificationToast ||
      !deviceSupported ||
      devicePermissionSet ||
      !showNotificationPermissionToast ||
      toastShownRef.current
    ) {
      return;
    }
    toastShownRef.current = true;

    const width = Math.min((window?.innerWidth ?? 650) - 50, 600);
    const showActionButton = width > 450;

    const setHideToast = () =>
      localStorage.setItem(SHOW_NOTIFICATION_PERMISSION_TOAST_KEY, 'false');
    toast.showToast({
      title: t('push_notifications.initial_toast.enable.title'),
      description: t('push_notifications.initial_toast.enable.description'),
      actionText: showActionButton
        ? t('push_notifications.request_permission')
        : undefined,
      actionAltText: showActionButton
        ? 'request notification permission'
        : undefined,
      duration: Infinity, // show indefinitely
      width: `${width}px`,
      showClose: true,
      // click is required for browser to show permission prompt
      onActionClick: showActionButton
        ? () => {
            setHideToast();

            Notification.requestPermission().then(permission => {
              setDevicePermissionSet(permission !== 'default');
              setDevicePermissionGranted(permission === 'granted');
            });
          }
        : undefined,
      onClick: () => {
        setHideToast();
        navigate(getAppRoute(NOTIFICATION_SETTINGS_ROUTE));
      },
      onClose: () => {
        setHideToast();
      },
    });
  }, [
    suppressNotificationToast,
    deviceSupported,
    devicePermissionSet,
    showNotificationPermissionToast,
    setDevicePermissionGranted,
    setDevicePermissionSet,
    toast,
    t,
    navigate,
  ]);

  // prevent multiple activations
  const firebaseEnabledRef = useRef<boolean | undefined>(undefined);

  useEffect(() => () => unsubscribeRef.current?.(), []);

  useEffect(() => {
    const unsubscribe = () => {
      unsubscribeRef.current?.();
    };

    const enabled = Boolean(isAuthenticated && devicePermissionGranted);
    if (!deviceSupported || !enabled || firebaseEnabledRef.current) {
      return unsubscribe;
    }

    firebaseEnabledRef.current = true;

    enableFirebase().then(() => {
      const messaging = getMessaging();
      unsubscribeRef.current = onMessage(messaging, payload =>
        showNotificationToast(
          payload,
          window.location.pathname,
          toast,
          navigate,
        ),
      );
    });

    return unsubscribe;
  }, [
    deviceSupported,
    isAuthenticated,
    devicePermissionGranted,
    toast,
    navigate,
  ]);

  return null;
}

export default FireBase;
