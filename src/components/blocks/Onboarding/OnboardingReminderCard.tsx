import { useState } from 'react';

import {
  Button,
  ButtonAppearance,
  StatusMessage,
  StatusTypes,
  Switch,
  Text,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';
import useSWR, { mutate as mutateGlobal } from 'swr';

import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationChannel,
  NotificationSettings,
  saveOnboardingReminder,
} from '../../../api/notificationSettings';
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
`;

const OptionLabel = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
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
  const requestPermission = useNotificationStore(s => s.requestPermission);
  const [choices, setChoices] = useState<
    Partial<Record<NotificationChannel, boolean>>
  >({});
  const [error, setError] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const onboarding = settings?.categories.find(
    entry => entry.category === 'onboarding',
  )?.channels;
  if (!onboarding) return null;

  const hasSms = onboarding.sms === 'on' || onboarding.sms === 'locked';
  const offered = CHANNELS.filter(channel =>
    channel === 'sms' ? hasSms : onboarding[channel],
  );
  const isLocked = (channel: NotificationChannel) =>
    onboarding[channel] === 'locked';
  const isOn = (channel: NotificationChannel) =>
    isLocked(channel) || (choices[channel] ?? onboarding[channel] === 'on');
  const start = new Date(appointmentStart);

  const save = async () => {
    setIsSaving(true);
    setError('');
    try {
      const updated = await saveOnboardingReminder(choices);
      if (isOn('push')) requestPermission();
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
          <OptionRow key={channel}>
            <OptionLabel>
              <Text>{t(`notification_settings.channel.${channel}`)}</Text>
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
