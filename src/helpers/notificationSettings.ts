import type {
  NotificationCategory,
  NotificationChannel,
  NotificationSettings,
} from '../api/notificationSettings.ts';

export const withChannelEnabled = (
  settings: NotificationSettings,
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean,
): NotificationSettings => ({
  ...settings,
  categories: settings.categories.map(entry =>
    entry.category === category
      ? {
          ...entry,
          channels: { ...entry.channels, [channel]: enabled ? 'on' : 'off' },
        }
      : entry,
  ),
});

export const hasUnavailableSms = (settings: NotificationSettings) =>
  settings.categories.some(entry => entry.channels.sms === 'unavailable');
