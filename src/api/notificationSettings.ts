import { apiFetch } from './helpers';

export const NOTIFICATION_SETTINGS_ENDPOINT = '/api/notification_settings/';

export const getEmailPreferencesEndpoint = (emailSettingsHash: string) =>
  `/api/email_settings/${emailSettingsHash}/`;

export type NotificationCategory =
  | 'messages'
  | 'calls'
  | 'matching'
  | 'onboarding'
  | 'random_call_reminder'
  | 'account'
  | 'journeys'
  | 'community'
  | 'newsletter';

export type NotificationChannel = 'push' | 'in_app' | 'email' | 'sms';

/** `unavailable`: SMS without a German mobile number. A channel missing from `channels` is not offered. */
export type ChannelState = 'on' | 'off' | 'locked' | 'unavailable';

export interface CategorySettings {
  category: NotificationCategory;
  channels: Partial<Record<NotificationChannel, ChannelState>>;
}

export interface NotificationSettings {
  email: string;
  categories: CategorySettings[];
}

export const updateNotificationSetting = (
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean,
) =>
  apiFetch<NotificationSettings>(NOTIFICATION_SETTINGS_ENDPOINT, {
    method: 'POST',
    body: { category, channel, enabled },
  });

export const updateEmailPreference = (
  emailSettingsHash: string,
  category: NotificationCategory,
  enabled: boolean,
) =>
  apiFetch<NotificationSettings>(
    getEmailPreferencesEndpoint(emailSettingsHash),
    {
      method: 'POST',
      body: { category, enabled },
    },
  );

export const unsubscribeFromAllEmails = (emailSettingsHash: string) =>
  apiFetch<NotificationSettings>(
    `${getEmailPreferencesEndpoint(emailSettingsHash)}unsubscribe_all/`,
    { method: 'POST' },
  );
