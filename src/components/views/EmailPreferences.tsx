import { useState } from 'react';

import {
  BellIcon,
  Button,
  ButtonAppearance,
  Card,
  CardHeader,
  CardSizes,
  Link,
  Loading,
  LoadingSizes,
  StatusMessage,
  StatusTypes,
  Text,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import styled from 'styled-components';
import useSWR from 'swr';

import {
  getEmailPreferencesEndpoint,
  NotificationCategory,
  NotificationChannel,
  NotificationSettings,
  unsubscribeFromAllEmails,
  updateEmailPreference,
} from '../../api/notificationSettings';
import { getAppLinkProps } from '../../helpers/links';
import { withChannelEnabled } from '../../helpers/notificationSettings';
import { getAppRoute, NOTIFICATION_SETTINGS_ROUTE } from '../../router/routes';
import ChannelSwitch from '../blocks/NotificationSettings/ChannelSwitch';
import {
  CategoryDetails,
  GROUPS,
  GroupTitle,
} from '../blocks/NotificationSettings/NotificationSettings';

const Row = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.medium};
  padding: ${({ theme }) => theme.spacing.small} 0;
  border-bottom: 1px solid ${({ theme }) => theme.color.border.subtle};

  > :first-child {
    flex: 1;
  }
`;

const Bottom = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.small};
  margin-top: ${({ theme }) => theme.spacing.medium};
`;

const SettingsHint = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  width: 100%;
  padding: ${({ theme }) => theme.spacing.small};
  border-radius: ${({ theme }) => theme.radius.small};
  background: ${({ theme }) => theme.color.surface.secondary};
  color: ${({ theme }) => theme.color.text.link};

  > p {
    flex: 1;
    color: ${({ theme }) => theme.color.text.primary};
  }
`;

const EmailPreferences = () => {
  const { t } = useTranslation();
  const { emailSettingsHash = '' } = useParams();
  const [saveFailed, setSaveFailed] = useState(false);
  const {
    data: settings,
    error,
    mutate,
  } = useSWR<NotificationSettings>(
    getEmailPreferencesEndpoint(emailSettingsHash),
  );

  const save = (
    request: Promise<NotificationSettings>,
    optimistic?: NotificationSettings,
  ) => {
    setSaveFailed(false);
    mutate(request, {
      optimisticData: optimistic,
      rollbackOnError: true,
      revalidate: false,
    }).catch(() => setSaveFailed(true));
  };

  const onChange = (
    category: NotificationCategory,
    _channel: NotificationChannel,
    enabled: boolean,
  ) =>
    save(
      updateEmailPreference(emailSettingsHash, category, enabled),
      settings && withChannelEnabled(settings, category, 'email', enabled),
    );

  const emailStates = Object.fromEntries(
    (settings?.categories ?? []).map(entry => [
      entry.category,
      entry.channels.email,
    ]),
  );

  return (
    <Card width={CardSizes.Medium}>
      <CardHeader>{t('email_preferences.title')}</CardHeader>
      {error && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('email_preferences.not_found')}
        </StatusMessage>
      )}
      {!settings && !error && <Loading size={LoadingSizes.Medium} />}
      {settings && (
        <>
          <Text>{t('email_preferences.intro')}</Text>
          {GROUPS.map(({ heading, categories }) => {
            const shown = categories.filter(category => emailStates[category]);
            if (!shown.length) return null;
            return (
              <div key={heading ?? 'main'}>
                {heading && <GroupTitle heading={heading} />}
                {shown.map(category => (
                  <Row key={category}>
                    <CategoryDetails category={category} />
                    <ChannelSwitch
                      category={category}
                      channel="email"
                      state={emailStates[category]}
                      onChange={onChange}
                    />
                  </Row>
                ))}
              </div>
            );
          })}
          {saveFailed && (
            <StatusMessage type={StatusTypes.Error} visible>
              {t('notification_settings.save_failed')}
            </StatusMessage>
          )}
          <Bottom>
            <Button
              appearance={ButtonAppearance.Secondary}
              onClick={() => save(unsubscribeFromAllEmails(emailSettingsHash))}
            >
              {t('email_preferences.unsubscribe_all')}
            </Button>
            <SettingsHint>
              <BellIcon label="" width="18" height="18" />
              <Text>{t('email_preferences.settings_hint')}</Text>
              <Link
                {...getAppLinkProps(getAppRoute(NOTIFICATION_SETTINGS_ROUTE))}
              >
                {t('email_preferences.settings_link')}
              </Link>
            </SettingsHint>
          </Bottom>
        </>
      )}
    </Card>
  );
};

export default EmailPreferences;
