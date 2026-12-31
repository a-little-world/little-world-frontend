import { create } from 'zustand';

import { environment } from '../../environment';
import useReceiveHandlerStore from './receiveHandler';

interface NotificationState {
  deviceSupported: boolean | undefined;
  devicePermissionSet: boolean | undefined;
  devicePermissionGranted: boolean | undefined;
  canAskAgain: boolean | undefined;
  setDeviceSupported: (deviceSupported: boolean | undefined) => void;
  setBrowserPermission: (
    permission: typeof Notification.permission | undefined,
  ) => void;
  requestPermission: () => Promise<void>;
  openNotificationSettings: () => Promise<void>;
}

const sendToNative = (
  action: 'REGISTER_DEVICE_PUSH_TOKEN' | 'OPEN_NOTIFICATION_SETTINGS',
) =>
  useReceiveHandlerStore
    .getState()
    .sendMessageToReactNative?.({ action, payload: {} });

// native fills the permission fields through PUSH_PERMISSION_CHANGED
const useNotificationStore = create<NotificationState>((set, get) => ({
  deviceSupported: undefined,
  devicePermissionSet: undefined,
  devicePermissionGranted: undefined,
  canAskAgain: undefined,
  setDeviceSupported: deviceSupported => set({ deviceSupported }),
  setBrowserPermission: permission =>
    set({
      devicePermissionSet: permission !== undefined && permission !== 'default',
      devicePermissionGranted: permission === 'granted',
      canAskAgain: permission === 'default',
    }),
  requestPermission: async () => {
    if (environment.isNative) {
      // native asks for permission before registering the token
      await sendToNative('REGISTER_DEVICE_PUSH_TOKEN');
      return;
    }
    if (!get().deviceSupported) {
      return;
    }
    get().setBrowserPermission(await Notification.requestPermission());
  },
  openNotificationSettings: async () => {
    await sendToNative('OPEN_NOTIFICATION_SETTINGS');
  },
}));

export default useNotificationStore;
