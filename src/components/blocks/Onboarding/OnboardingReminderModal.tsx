import { useEffect, useState } from 'react';

import { useTranslation } from 'react-i18next';
import useSWR from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import Modal from '../../atoms/Modal';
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
  const [showAfterBooking, setShowAfterBooking] = useState<boolean>();
  useEffect(() => {
    if (user && showAfterBooking === undefined) setShowAfterBooking(!isDue);
  }, [user, showAfterBooking, isDue]);
  const open = isDue && (requested || Boolean(showAfterBooking));

  const close = () => {
    setShowAfterBooking(false);
    onClose();
  };

  return (
    <Modal open={open} onClose={close} label={t('onboarding_reminder.title')}>
      {open && (
        <OnboardingReminderCard
          appointmentStart={appointmentStart as string}
          onSaved={close}
        />
      )}
    </Modal>
  );
}

export default OnboardingReminderModal;
