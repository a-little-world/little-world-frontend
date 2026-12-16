import { useEffect, useRef } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  ButtonVariations,
  CalendarAddIcon,
  Card,
  CardSizes,
  Gradients,
  Link,
  MatchSearchingImage,
  Text,
  TextTypes,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled, { css } from 'styled-components';
import useSWR from 'swr';

import { USER_ENDPOINT } from '../../../api/endpoints';
import { formatDate, formatTime } from '../../../helpers/date';
import { openCalFallback, whenCalReady } from '../../../hooks/useCalEmbed';
import { getAppRoute, USER_FORM_ROUTES } from '../../../router/routes';
import { isOnboardingReminderDue } from '../Onboarding/OnboardingReminderModal';
import { PROFILE_CARD_HEIGHT } from './ProfileCard';

const StyledCard = styled(Card)<{ $hasMatch?: boolean }>`
  align-items: center;
  border-color: ${({ theme }) => theme.color.border.subtle};
  gap: ${({ theme, $hasMatch }) =>
    $hasMatch ? theme.spacing.small : theme.spacing.xxsmall};
  justify-content: center;
  order: ${({ $hasMatch }) => ($hasMatch ? 1 : 0)};
  height: ${PROFILE_CARD_HEIGHT};
`;

const WelcomeTitle = styled(Text)`
  color: ${({ theme }) => theme.color.text.heading};
  max-width: 280px; // ensures it wraps correctly
`;

const CancelSearchButton = styled(Button)`
  color: ${({ theme }) => theme.color.text.link};
  margin-top: ${({ theme }) => theme.spacing.small};
`;

const SearchingImage = styled(MatchSearchingImage)<{ $hasMatch?: boolean }>`
  height: ${({ $hasMatch }) => ($hasMatch ? '140px' : '72px')};
  margin-bottom: ${({ theme, $hasMatch }) =>
    $hasMatch ? '0' : theme.spacing.xxxsmall};
  flex-shrink: 0;
`;

const MatchingCallImage = styled(CalendarAddIcon)`
  height: 60px;
  width: 60px;
  margin-bottom: ${({ theme }) => theme.spacing.xxxsmall};
  flex-shrink: 0;
`;

const Note = styled(Text)`
  margin-bottom: ${({ theme }) => theme.spacing.xxxsmall};
`;

const AppointmentButton = styled(Button)<{ $isLink?: boolean }>`
  ${({ theme, $isLink }) =>
    $isLink &&
    css`
      color: ${theme.color.text.link};
    `}
`;

const getCardState = ({
  hasMatch,
  hasAppointment,
  isOnboarded,
}: {
  hasMatch: boolean;
  hasAppointment: boolean;
  isOnboarded: boolean;
}) => {
  if (hasMatch) return 'matched';
  if (isOnboarded) return 'onboarding_completed';
  if (hasAppointment) return 'pre_match_call_booked';
  return 'pre_match_call_not_booked';
};

export function SearchingCard({
  setShowCancel,
  onUpdateOnboardingReminder,
}: {
  setShowCancel: (showCancel: boolean) => void;
  onUpdateOnboardingReminder: () => void;
}) {
  const {
    t,
    i18n: { language },
  } = useTranslation();

  const appointmentBtn = useRef<HTMLButtonElement>(null);

  const { data: user } = useSWR(USER_ENDPOINT);
  const hasMatch = user?.hasMatch;
  const preMatchingAppointment = user?.preMatchingAppointment;
  const calComAppointmentLink = user?.calComAppointmentLink;
  const preMatchingCallJoinLink = user?.preMatchingCallJoinLink;
  const isOnboarded = user?.isOnboarded;

  const cardState = getCardState({
    hasMatch,
    isOnboarded,
    hasAppointment: !!preMatchingAppointment,
  });

  const isBookedState = cardState === 'pre_match_call_booked';

  useEffect(() => {
    if (!user || isOnboarded || isBookedState || !appointmentBtn?.current) {
      return () => {};
    }
    // Wait for cal embedding script to fully load
    return whenCalReady(() => appointmentBtn.current?.click());
  }, [user, isOnboarded, isBookedState]);

  return (
    <StyledCard width={CardSizes.Small} $hasMatch={hasMatch}>
      {hasMatch ? (
        <>
          <SearchingImage $hasMatch={hasMatch} />
          <Text center>{t('matching_state_searching_trans')}</Text>
        </>
      ) : (
        <>
          <WelcomeTitle tag="h3" type={TextTypes.Heading4} center>
            {t(`searching_card.${cardState}_title`)}
          </WelcomeTitle>
          {isOnboarded ? (
            <SearchingImage $hasMatch={hasMatch} />
          ) : (
            <MatchingCallImage gradient={Gradients.Orange} />
          )}
          <Text center>{t(`searching_card.${cardState}_info_1`)}</Text>
          {isBookedState ? (
            <div>
              <Text center type={TextTypes.Body4} bold>
                {formatDate(
                  new Date(preMatchingAppointment?.start_time),
                  'cccc, do LLLL',
                  language,
                )}
              </Text>
              <Note center type={TextTypes.Body4} bold>
                {formatTime(new Date(preMatchingAppointment?.start_time))} -{' '}
                {formatTime(new Date(preMatchingAppointment?.end_time))}
              </Note>
            </div>
          ) : (
            <Note center>{t(`searching_card.${cardState}_info_2`)}</Note>
          )}
        </>
      )}

      {isOnboarded || hasMatch ? (
        <>
          <Link
            buttonAppearance={ButtonAppearance.Primary}
            buttonSize={ButtonSizes.Stretch}
            to={getAppRoute(USER_FORM_ROUTES.PARTNER_1)}
          >
            {t('searching_card.modify_search')}
          </Link>
          <CancelSearchButton
            variation={ButtonVariations.Inline}
            onClick={() => setShowCancel(true)}
          >
            {t('searching_card.cancel_search')}
          </CancelSearchButton>
        </>
      ) : (
        <>
          {isBookedState && (
            <Link
              buttonAppearance={ButtonAppearance.Primary}
              buttonSize={ButtonSizes.Stretch}
              to={preMatchingCallJoinLink}
            >
              {t(`searching_card.${cardState}_join_call`)}
            </Link>
          )}
          <AppointmentButton
            ref={appointmentBtn}
            data-cal-link={calComAppointmentLink}
            data-cal-config='{"layout":"month_view"}'
            onClick={() => openCalFallback(calComAppointmentLink)}
            size={ButtonSizes.Stretch}
            variation={
              isBookedState ? ButtonVariations.Inline : ButtonVariations.Basic
            }
            $isLink={isBookedState}
          >
            {t(`searching_card.${cardState}_cta`)}
          </AppointmentButton>
          {isOnboardingReminderDue(user) && (
            <AppointmentButton
              onClick={onUpdateOnboardingReminder}
              variation={ButtonVariations.Inline}
              $isLink
            >
              {t('onboarding_reminder.update')}
            </AppointmentButton>
          )}
        </>
      )}
    </StyledCard>
  );
}

export default SearchingCard;
