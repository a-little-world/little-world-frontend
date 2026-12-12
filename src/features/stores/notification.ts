import { create } from 'zustand';

interface NotificationState {
  deviceSupported: boolean | undefined;
  devicePermissionSet: boolean | undefined;
  devicePermissionGranted: boolean | undefined;
  setDeviceSupported: (deviceSupported: boolean | undefined) => void;
  setDevicePermissionSet: (devicePermissionSet: boolean | undefined) => void;
  setDevicePermissionGranted: (
    devicePermissionGranted: boolean | undefined,
  ) => void;
}

const useNotificationStore = create<NotificationState>(set => ({
  deviceSupported: undefined,
  devicePermissionSet: undefined,
  devicePermissionGranted: undefined,
  setDeviceSupported: deviceSupported => set({ deviceSupported }),
  setDevicePermissionSet: devicePermissionSet => set({ devicePermissionSet }),
  setDevicePermissionGranted: devicePermissionGranted =>
    set({ devicePermissionGranted }),
}));

export default useNotificationStore;
