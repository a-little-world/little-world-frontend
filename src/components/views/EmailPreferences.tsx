import { useState } from 'react';

import {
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
  TextTypes,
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
import { ApiError } from '../../api/types';
import { getAppLinkProps } from '../../helpers/links';
import { withChannelEnabled } from '../../helpers/notificationSettings';
import { getAppRoute, NOTIFICATION_SETTINGS_ROUTE } from '../../router/routes';
import Note from '../atoms/Note';
import ChannelSwitch from '../blocks/NotificationSettings/ChannelSwitch';
import LoadFailedNote from '../blocks/NotificationSettings/LoadFailedNote';
import {
  GROUPS,
  GroupTitle,
  SettingDetails,
} from '../blocks/NotificationSettings/NotificationSettings';

const SwitchRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.medium};
  padding: ${({ theme }) => theme.spacing.xsmall} 0;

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

const EmailPreferences = () => {
  const { t } = useTranslation();
  const { emailSettingsHash = '' } = useParams();
  const [saveFailed, setSaveFailed] = useState(false);
  const {
    data: settings,
    error,
    mutate,
  } = useSWR<NotificationSettings, ApiError>(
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
    }).catch(() => {
      setSaveFailed(true);
      mutate();
    });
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
      {!settings && error?.status === 404 && (
        <StatusMessage type={StatusTypes.Error} visible>
          {t('email_preferences.not_found')}
        </StatusMessage>
      )}
      {!settings && error && error.status !== 404 && (
        <LoadFailedNote onRetry={() => mutate()} />
      )}
      {!settings && !error && <Loading size={LoadingSizes.Medium} />}
      {settings && (
        <>
          <Text>{t('email_preferences.intro')}</Text>
          {GROUPS.map(({ heading, categories }) => {
            const shown = categories.filter(category => emailStates[category]);
            if (!shown.length) return null;
            return (
              <div key={heading}>
                <GroupTitle heading={heading} />
                {shown.map(category => (
                  <SwitchRow key={category}>
                    <SettingDetails
                      labelKey={`notification_settings.category.${category}`}
                    />
                    <ChannelSwitch
                      category={category}
                      channel="email"
                      state={emailStates[category]}
                      onChange={onChange}
                    />
                  </SwitchRow>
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
            <Note center={false}>
              {t('email_preferences.settings_hint')}{' '}
              <Link
                textType={TextTypes.Body6}
                {...getAppLinkProps(getAppRoute(NOTIFICATION_SETTINGS_ROUTE))}
              >
                {t('email_preferences.settings_link')}
              </Link>
            </Note>
          </Bottom>
        </>
      )}
    </Card>
  );
};

export default EmailPreferences;
