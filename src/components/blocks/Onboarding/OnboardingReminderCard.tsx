import { useState } from 'react';

import {
  Button,
  ButtonAppearance,
  InputWidth,
  StatusMessage,
  StatusTypes,
  Switch,
  Text,
  TextInput,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import useSWR, { mutate as mutateGlobal } from 'swr';

import { mutateUserData } from '../../../api';
import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationChannel,
  NotificationSettings,
  saveOnboardingReminder,
} from '../../../api/notificationSettings';
import { LANGUAGES } from '../../../constants';
import useNotificationStore from '../../../features/stores/notification';
import { formatDate, formatTime } from '../../../helpers/date';
import ButtonsContainer from '../../atoms/ButtonsContainer';
import ModalCard, { ModalTitle } from '../Cards/ModalCard';

const CHANNELS: NotificationChannel[] = ['push', 'email', 'sms'];

const Options = styled.div`
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  border-radius: ${({ theme }) => theme.radius.small};
  padding: 0 ${({ theme }) => theme.spacing.small};
`;

const OptionRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  min-height: 56px;

  & + & {
    border-top: 1px solid ${({ theme }) => theme.color.border.subtle};
  }
`;

const OptionLabel = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
`;

const Muted = styled(Text)`
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const PhoneField = styled.div`
  padding-bottom: ${({ theme }) => theme.spacing.small};
`;

function OnboardingReminderCard({
  appointmentStart,
  onSaved,
}: {
  appointmentStart: string;
  onSaved?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const { data: settings } = useSWR<NotificationSettings>(
    NOTIFICATION_SETTINGS_ENDPOINT,
  );
  const devicePermissionSet = useNotificationStore(s => s.devicePermissionSet);
  const [choices, setChoices] = useState<
    Partial<Record<NotificationChannel, boolean>>
  >({});
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneError, setPhoneError] = useState('');
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const onboarding = settings?.categories.find(
    entry => entry.category === 'onboarding',
  )?.channels;
  if (!onboarding) return null;

  const offered = CHANNELS.filter(channel => onboarding[channel]);
  const isLocked = (channel: NotificationChannel) =>
    onboarding[channel] === 'locked';
  const isOn = (channel: NotificationChannel) =>
    isLocked(channel) || (choices[channel] ?? onboarding[channel] === 'on');
  const needsPhoneNumber = isOn('sms') && onboarding.sms === 'unavailable';
  const start = new Date(appointmentStart);

  const savePhoneNumber = () =>
    new Promise((resolve, reject) => {
      mutateUserData({ phone_mobile: phoneNumber }, resolve, reject);
    }).then(
      () => true,
      () => false,
    );

  const save = async () => {
    if (needsPhoneNumber && !phoneNumber.trim()) {
      setPhoneError(t('error.required'));
      return;
    }
    setIsSaving(true);
    setError('');
    try {
      if (needsPhoneNumber && !(await savePhoneNumber())) {
        setPhoneError(t('onboarding_reminder.phone_invalid'));
        return;
      }
      const updated = await saveOnboardingReminder(choices);
      if (isOn('push') && !devicePermissionSet && globalThis.Notification) {
        Notification.requestPermission();
      }
      mutateGlobal(NOTIFICATION_SETTINGS_ENDPOINT, updated, {
        revalidate: false,
      });
      onSaved?.();
    } catch {
      setError(t('notification_settings.save_failed'));
    } finally {
      setIsSaving(false);
    }
  };

  const subLabel = (channel: NotificationChannel) => {
    if (channel === 'push' && !devicePermissionSet)
      return t('onboarding_reminder.push_permission');
    return undefined;
  };

  return (
    <ModalCard>
      <ModalTitle>{t('onboarding_reminder.title')}</ModalTitle>
      <Text>
        {t('onboarding_reminder.description', {
          date: `${formatDate(start, 'EEE, d LLL', i18n.language)}, ${formatTime(start)}`,
        })}
      </Text>
      <Options>
        {offered.map(channel => (
          <div key={channel}>
            <OptionRow>
              <OptionLabel>
                <Text>{t(`notification_settings.channel.${channel}`)}</Text>
                {subLabel(channel) && (
                  <Muted type={TextTypes.Body6}>{subLabel(channel)}</Muted>
                )}
              </OptionLabel>
              <Switch
                id={`onboarding-reminder-${channel}`}
                aria-label={t(`notification_settings.channel.${channel}`)}
                checked={isOn(channel)}
                disabled={isLocked(channel)}
                onCheckedChange={enabled =>
                  setChoices(current => ({ ...current, [channel]: enabled }))
                }
                cannotError
              />
            </OptionRow>
            {channel === 'sms' && needsPhoneNumber && (
              <PhoneField>
                <TextInput
                  id="onboarding-reminder-phone"
                  label={t('onboarding_reminder.phone_label')}
                  type="tel"
                  onlyCountries={[LANGUAGES.de]}
                  width={InputWidth.Medium}
                  error={phoneError}
                  onChange={event => {
                    setPhoneNumber(event.target.value);
                    setPhoneError('');
                  }}
                />
              </PhoneField>
            )}
          </div>
        ))}
      </Options>
      {error && (
        <StatusMessage type={StatusTypes.Error} visible>
          {error}
        </StatusMessage>
      )}
      <ButtonsContainer>
        <Button
          appearance={ButtonAppearance.Primary}
          onClick={save}
          loading={isSaving}
          disabled={isSaving}
        >
          {t('onboarding_reminder.save')}
        </Button>
      </ButtonsContainer>
    </ModalCard>
  );
}

export default OnboardingReminderCard;
