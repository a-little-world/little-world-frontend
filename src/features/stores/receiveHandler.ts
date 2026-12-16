import type { MessagePayload } from '@firebase/messaging';
import { NavigateOptions } from 'react-router-dom';
import { create } from 'zustand';

import { TokenStatus } from '../../api/types';

export type NotificationPayload = Pick<MessagePayload, 'notification' | 'data'>;

export interface PushPermission {
  supported: boolean;
  permissionSet: boolean;
  granted: boolean;
  canAskAgain: boolean;
}

export type DomCommunicationResponse =
  | { ok: true; data?: any | undefined }
  | { ok: false; error: string };

export type DomCommunicationMessage =
  | {
      action: 'NAVIGATE';
      requestId?: string;
      payload: {
        path: string;
        options?: NavigateOptions;
      };
    }
  | {
      action: 'NAVIGATE_BACK';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'WEBVIEW_READY';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'NATIVE_READY';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'GET_WINDOW_ORIGIN';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'NOTIFICATION_RECEIVED';
      requestId?: string;
      payload: NotificationPayload;
    }
  | {
      action: 'NOTIFICATION_CLICKED';
      requestId?: string;
      payload: NotificationPayload;
    }
  | {
      action: 'GET_INTEGRITY_TOKEN';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'PUSH_PERMISSION_CHANGED';
      requestId?: string;
      payload: PushPermission;
    }
  | {
      action: 'OPEN_NOTIFICATION_SETTINGS';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'REGISTER_DEVICE_PUSH_TOKEN';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'UNREGISTER_DEVICE_PUSH_TOKEN';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'PING';
      requestId?: string;
      payload: {
        message: string;
      };
    }
  | {
      action: 'RESPONSE';
      requestId: string;
      payload: DomCommunicationResponse;
    }
  | {
      action: 'CONSOLE_LOG';
      requestId?: string;
      payload: {
        message?: any;
        params?: any[];
      };
    }
  | {
      action: 'SET_DEBUG_CONFIG';
      requestId?: string;
      payload: {
        debugEnabled: boolean;
        backendUrlOverride: string | null;
      };
    }
  | {
      action: 'CALL_STATE_CHANGED';
      requestId?: string;
      payload: {
        inCall: boolean;
      };
    }
  | {
      action: 'GET_AUDIO_STATE';
      requestId?: string;
      payload: {};
    }
  | {
      action: 'SET_THEME';
      requestId?: string;
      payload: {
        mode: 'light' | 'dark';
      };
    }
  | {
      action: 'NAVIGATE_TO_LOGIN';
      requestId?: string;
      payload: {
        sessionExpired: boolean;
      };
    }
  | {
      action: 'SET_USER';
      requestId?: string;
      payload: {
        id: string | null;
      };
    }
  | {
      action: 'SET_TOKEN_STATE';
      requestId?: string;
      payload: {
        isRefreshing: boolean;
        status?: TokenStatus;
      };
    }
  | {
      action: 'LOG_ERROR';
      requestId?: string;
      payload: {
        message: string;
        stack?: string;
      };
    };

export type DomCommunicationMessageFn = (
  message: DomCommunicationMessage,
) => Promise<DomCommunicationResponse>;

interface ReceiveHandlerState {
  handler: DomCommunicationMessageFn | null;
  sendMessageToReactNative: DomCommunicationMessageFn | null;
  setHandler: (handler: DomCommunicationMessageFn | null) => void;
  setSendMessageToReactNative: (
    sendMessage: DomCommunicationMessageFn | null,
  ) => void;
  clearHandler: () => void;
}

const useReceiveHandlerStore = create<ReceiveHandlerState>(set => ({
  handler: null,
  sendMessageToReactNative: null,
  setHandler: handler => set({ handler }),
  setSendMessageToReactNative: sendMessage =>
    set({ sendMessageToReactNative: sendMessage }),
  clearHandler: () => set({ handler: null }),
}));

export default useReceiveHandlerStore;
