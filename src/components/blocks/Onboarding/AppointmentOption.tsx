import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  CalendarAddIcon,
  CardFooter,
  CardSizes,
  Gradients,
  Link,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled from 'styled-components';

import { formatDate, formatTime } from '../../../helpers/date';
import { openCalFallback } from '../../../hooks/useCalEmbed';
import {
  OptionCard,
  OptionSubtext,
  OptionTitle,
  StackedCardFooter,
  StatBoxFullWidth,
  StatsGridFullWidth,
  StatValue,
} from './Onboarding.styles';

const MatchingCallImage = styled(CalendarAddIcon)`
  height: 60px;
  width: 60px;
  margin-bottom: ${({ theme }) => theme.spacing.xxxsmall};
  flex-shrink: 0;
`;

const getCardState = ({ hasAppointment }: { hasAppointment: boolean }) => {
  if (hasAppointment) return 'pre_match_call_booked';
  return 'pre_match_call_not_booked';
};

function AppointmentOption({
  bookAppointmentLink,
  onboardingAppointment,
  joinCallLink,
  onUpdateReminder,
}: {
  bookAppointmentLink?: string;
  onboardingAppointment?: { start_time: string; end_time: string };
  joinCallLink?: string;
  onUpdateReminder?: () => void;
}) {
  const { t, i18n } = useTranslation();
  const isBooked = !!onboardingAppointment?.start_time;

  const cardState = getCardState({ hasAppointment: isBooked });

  return (
    <OptionCard $inProgress={isBooked} width={CardSizes.Medium}>
      <MatchingCallImage gradient={Gradients.Orange} />
      <OptionTitle type={TextTypes.Heading4}>
        {isBooked
          ? t('onboarding_selection.appointment_booked_heading')
          : t('onboarding_selection.book_appointment_title')}
      </OptionTitle>
      <OptionSubtext type={TextTypes.Body5}>
        {isBooked
          ? t('onboarding_selection.appointment_booked_description')
          : t('onboarding_selection.book_appointment_subtext')}
      </OptionSubtext>
      {!isBooked && (
        <CardFooter>
          <Button
            data-cal-link={bookAppointmentLink}
            data-cal-config='{"layout":"month_view"}'
            onClick={() => openCalFallback(bookAppointmentLink)}
            size={ButtonSizes.Stretch}
            appearance={ButtonAppearance.Primary}
          >
            {t(`searching_card.${cardState}_cta`)}
          </Button>
        </CardFooter>
      )}
      {isBooked && (
        <>
          <StatsGridFullWidth>
            <StatBoxFullWidth>
              <StatValue type={TextTypes.Heading5}>
                {formatDate(
                  new Date(onboardingAppointment.start_time),
                  'cccc, do LLLL',
                  i18n.language,
                )}
              </StatValue>
              <StatValue type={TextTypes.Heading5}>
                {formatTime(new Date(onboardingAppointment.start_time))}
                {' – '}
                {formatTime(new Date(onboardingAppointment.end_time))}
              </StatValue>
            </StatBoxFullWidth>
          </StatsGridFullWidth>
          <StackedCardFooter>
            <Link
              buttonAppearance={ButtonAppearance.Primary}
              buttonSize={ButtonSizes.Stretch}
              to={joinCallLink}
            >
              {t('searching_card.pre_match_call_booked_join_call')}
            </Link>
            <Button
              data-cal-link={bookAppointmentLink}
              data-cal-config='{"layout":"month_view"}'
              onClick={() => openCalFallback(bookAppointmentLink)}
              appearance={ButtonAppearance.Secondary}
              size={ButtonSizes.Stretch}
            >
              {t('searching_card.pre_match_call_booked_cta')}
            </Button>
            {onUpdateReminder && (
              <Button
                onClick={onUpdateReminder}
                appearance={ButtonAppearance.Secondary}
                size={ButtonSizes.Stretch}
              >
                {t('onboarding_reminder.update')}
              </Button>
            )}
          </StackedCardFooter>
        </>
      )}
    </OptionCard>
  );
}

export default AppointmentOption;
