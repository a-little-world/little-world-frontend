import { useEffect, useRef, useState } from 'react';

import { useTranslation } from 'react-i18next';
import useSWR from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationSettings,
} from '../../../api/notificationSettings';
import useSystemModalBlocker from '../../../hooks/useSystemModalBlocker';
import Modal from '../../atoms/Modal';
import ModalCard, { ModalTitle } from '../Cards/ModalCard';
import LoadFailedNote from '../NotificationSettings/LoadFailedNote';
import OnboardingReminderCard from './OnboardingReminderCard';

export const isOnboardingReminderDue = (user?: {
  isOnboarded?: boolean;
  preMatchingAppointment?: { start_time?: string };
}) => {
  const appointmentStart = user?.preMatchingAppointment?.start_time;
  return (
    Boolean(appointmentStart) &&
    !user?.isOnboarded &&
    new Date(appointmentStart as string) > new Date()
  );
};

function OnboardingReminderModal({
  requested = false,
  onClose = () => {},
}: {
  requested?: boolean;
  onClose?: () => void;
}) {
  const { t } = useTranslation();
  const { data: user } = useSWR(USER_ENDPOINT);
  const appointmentStart: string | undefined =
    user?.preMatchingAppointment?.start_time;
  const isDue = isOnboardingReminderDue(user);
  const {
    data: settings,
    error,
    mutate,
  } = useSWR<NotificationSettings>(
    isDue ? NOTIFICATION_SETTINGS_ENDPOINT : null,
  );
  const loadFailed = !settings && Boolean(error);
  const hasOnboardingSettings = Boolean(
    settings?.categories.some(entry => entry.category === 'onboarding'),
  );
  const [showAfterBooking, setShowAfterBooking] = useState<boolean>();
  // Show the reminder once when the appointment appears during this session. Tracking the
  // previous value also covers a booking that arrives before the first user payload.
  const hadAppointment = useRef<boolean | undefined>(undefined);
  useEffect(() => {
    if (!user) return;
    const hasAppointment = Boolean(user.preMatchingAppointment?.start_time);
    if (hadAppointment.current === undefined) {
      hadAppointment.current = hasAppointment;
      setShowAfterBooking(!isDue);
      return;
    }
    if (!hadAppointment.current && hasAppointment) {
      setShowAfterBooking(true);
    }
    hadAppointment.current = hasAppointment;
  }, [user, isDue]);
  const open =
    isDue &&
    ((requested && loadFailed) ||
      (hasOnboardingSettings && (requested || Boolean(showAfterBooking))));
  useSystemModalBlocker(open, 'onboarding-reminder');

  const close = () => {
    setShowAfterBooking(false);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} label={t('onboarding_reminder.title')}>
      {open &&
        (loadFailed ? (
          <ModalCard>
            <ModalTitle>{t('onboarding_reminder.title')}</ModalTitle>
            <LoadFailedNote onRetry={() => mutate()} />
          </ModalCard>
        ) : (
          <OnboardingReminderCard
            appointmentStart={appointmentStart as string}
            onSaved={close}
          />
        ))}
    </Modal>
  );
}

export default OnboardingReminderModal;
