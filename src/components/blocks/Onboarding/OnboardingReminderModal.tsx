import { useTranslation } from 'react-i18next';
import useSWR from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import {
  NOTIFICATION_SETTINGS_ENDPOINT,
  NotificationSettings,
} from '../../../api/notificationSettings';
import Modal from '../../atoms/Modal';
import OnboardingReminderCard from './OnboardingReminderCard';

function OnboardingReminderModal() {
  const { t } = useTranslation();
  const { data: user } = useSWR(USER_ENDPOINT);
  const { data: settings } = useSWR<NotificationSettings>(
    NOTIFICATION_SETTINGS_ENDPOINT,
  );
  const appointmentStart: string | undefined =
    user?.preMatchingAppointment?.start_time;
  const open =
    Boolean(appointmentStart) &&
    !user?.isOnboarded &&
    new Date(appointmentStart as string) > new Date() &&
    settings?.onboarding_reminder_set === false;

  return (
    <Modal open={open} locked label={t('onboarding_reminder.title')}>
      {open && (
        <OnboardingReminderCard appointmentStart={appointmentStart as string} />
      )}
    </Modal>
  );
}

export default OnboardingReminderModal;
