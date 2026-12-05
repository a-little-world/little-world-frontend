import { useState } from 'react';

import { Switch } from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import useSWR from 'swr';

import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationSettings,
  updateNotificationSetting,
} from '../../../api/notificationSettings';
import { withChannelEnabled } from '../../../helpers/notificationSettings';

const MailingLists = ({ hideLabel }: { hideLabel?: boolean }) => {
  const { t } = useTranslation();
  const [saveFailed, setSaveFailed] = useState(false);
  const { data: settings, mutate } = useSWR<NotificationSettings>(
    NOTIFICATION_SETTINGS_ENDPOINT,
  );
  if (!settings) return null;

  const subscribed =
    settings.categories.find(entry => entry.category === 'newsletter')?.channels
      .email === 'on';

  const onToggle = (enabled: boolean) => {
    setSaveFailed(false);
    mutate(updateNotificationSetting('newsletter', 'email', enabled), {
      optimisticData: current =>
        withChannelEnabled(current ?? settings, 'newsletter', 'email', enabled),
      rollbackOnError: true,
      revalidate: false,
    }).catch(() => setSaveFailed(true));
  };

  return (
    <Switch
      id="newsletter_subscribed"
      checked={subscribed}
      onCheckedChange={onToggle}
      error={saveFailed ? t('notification_settings.save_failed') : undefined}
      label={
        hideLabel
          ? undefined
          : t('mailing_lists.newsletter_subscription_toggle')
      }
      aria-label={t('mailing_lists.newsletter_subscription_toggle')}
      required={false}
    />
  );
};

export default MailingLists;
