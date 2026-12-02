import { useEffect, useMemo, useState } from 'react';

import {
  BellIcon,
  Button,
  ButtonAppearance,
  ButtonSizes,
  ButtonVariations,
  CalendarAddIcon,
  ClockIcon,
  ConfettiImage,
  CopyIcon,
  DownloadIcon,
  Link,
  MailIcon,
  TextTypes,
  TickIcon,
  Tooltip,
  WebIcon,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import { useTheme } from 'styled-components';

import { COMMUNITY_EVENT_FREQUENCIES } from '../../../constants/index';
import {
  calendarDaysUntil,
  formatDate,
  formatTimeRange,
  toTimeZone,
} from '../../../helpers/date';
import { CalendarEvent } from '../../../helpers/events';
import {
  downloadIcsFile,
  generateGoogleCalendarUrl,
  generateOutlookCalendarUrl,
} from '../../atoms/AddToCalendarButton';
import CalendarOptions from '../../blocks/CalendarOptions/CalendarOptions';
import { SUPPORT_EMAIL } from '../../blocks/PartnerSignUpCard/PartnerSignUpCard';
import {
  AppointmentCopy,
  AppointmentDate,
  AppointmentEyebrow,
  AppointmentRow,
  DashedDivider,
  DateLong,
  DateShort,
  DaysPill,
  DoorBadge,
  DoorKnob,
  DoorNumber,
  TimeLabel,
  TimeRow,
} from '../../blocks/PartnerSignUpCard/PartnerSignUpCard.styles';
import { PartnerEvent } from './constants';
import {
  ConfirmCard,
  ConfirmCards,
  ConfirmCardText,
  ConfirmCardTitle,
  ConfirmIntro,
  ConfirmLead,
  ConfirmPage,
  ConfirmTitle,
  InfoBar,
  InfoBarCopy,
  InfoBarSupport,
  InfoBarText,
  InfoBarWrap,
  LinkActions,
  LinkField,
  LinkRow,
  LinkValue,
} from './PartnerConfirmation.styles';

type PartnerConfirmationProps = {
  event: PartnerEvent;
  /** The access link (magic link): the same one the access mail and the reminders carry. */
  accessUrl: string;
};

type PartnerConfirmationIntroProps = {
  event: PartnerEvent;
};

const COPY_RESET_MS = 2500;

const CALENDAR_OPTIONS = [
  {
    key: 'google',
    Icon: CalendarAddIcon,
    open: (event: CalendarEvent) =>
      window.open(generateGoogleCalendarUrl(event), '_blank'),
  },
  {
    key: 'outlook',
    Icon: CalendarAddIcon,
    open: (event: CalendarEvent) =>
      window.open(generateOutlookCalendarUrl(event), '_blank'),
  },
  {
    key: 'ics',
    Icon: DownloadIcon,
    open: downloadIcsFile,
  },
] as const;

export const PartnerConfirmationIntro = ({
  event,
}: PartnerConfirmationIntroProps) => {
  const { t, i18n } = useTranslation();
  const startsAt = toTimeZone(event.startsAt, event.timeZone);

  return (
    <ConfirmIntro>
      <ConfettiImage
        label={t('partner_landing.success_icon_label')}
        width={130}
        height={130}
      />
      <ConfirmTitle>
        {t('partner_landing.success_title', {
          eventDate: formatDate(startsAt, 'd. MMMM', i18n.language),
        })}
      </ConfirmTitle>
      <ConfirmLead>{t('partner_landing.confirm.lead')}</ConfirmLead>
    </ConfirmIntro>
  );
};

/** Shown without the scheme; the field cuts the token off with an ellipsis. */
const displayLink = (url: string) => url.replace(/^https?:\/\/(www\.)?/, '');

const PartnerConfirmation = ({
  event,
  accessUrl,
}: PartnerConfirmationProps) => {
  const { t, i18n } = useTranslation();
  const theme = useTheme();
  const [copied, setCopied] = useState(false);
  const { timeZone } = event;
  const startsAt = toTimeZone(event.startsAt, timeZone);
  const endsAt = toTimeZone(event.endsAt, timeZone);
  const daysUntil = calendarDaysUntil(
    startsAt,
    toTimeZone(new Date(), timeZone),
  );

  const calendarEvent = useMemo<CalendarEvent>(
    () => ({
      frequency: COMMUNITY_EVENT_FREQUENCIES.once,
      title: event.companyName
        ? t('partner_landing.calendar.title', {
            companyName: event.companyName,
          })
        : t('partner_landing.calendar.title_generic'),
      description: t('partner_landing.calendar.description', {
        supportEmail: SUPPORT_EMAIL,
        link: accessUrl,
      }),
      startDate: event.startsAt,
      endDate: event.endsAt,
      durationInMinutes: 30,
      link: accessUrl,
    }),
    [accessUrl, event.companyName, event.endsAt, event.startsAt, t],
  );

  useEffect(() => {
    if (!copied) return undefined;
    const timeout = window.setTimeout(() => setCopied(false), COPY_RESET_MS);
    return () => window.clearTimeout(timeout);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(accessUrl);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  };

  return (
    <ConfirmPage>
      <ConfirmCards>
        <ConfirmCard>
          <AppointmentRow>
            <DoorBadge>
              <DoorNumber>{event.doorNumber}</DoorNumber>
              <DoorKnob />
            </DoorBadge>
            <AppointmentCopy>
              <AppointmentEyebrow>
                {t('partner_landing.appointment_eyebrow')}
              </AppointmentEyebrow>
              <AppointmentDate>
                <DateLong>
                  {formatDate(startsAt, 'EEEE, d. MMMM yyyy', i18n.language)}
                </DateLong>
                <DateShort>
                  {formatDate(startsAt, 'EEEEEE, d. MMMM yyyy', i18n.language)}
                </DateShort>
              </AppointmentDate>
              <TimeRow>
                <TimeLabel>
                  <ClockIcon
                    label={t('partner_landing.time_icon_label')}
                    width={18}
                    color={theme.color.text.primary}
                  />
                  {t('partner_landing.time_range', {
                    time: formatTimeRange(startsAt, endsAt),
                  })}
                </TimeLabel>
                {daysUntil >= 0 && (
                  <DaysPill>
                    {daysUntil === 0
                      ? t('partner_landing.today')
                      : t('partner_landing.in_days', { count: daysUntil })}
                  </DaysPill>
                )}
              </TimeRow>
            </AppointmentCopy>
          </AppointmentRow>
          <DashedDivider />
          <ConfirmCardTitle>
            {t('partner_landing.confirm.link_title')}
          </ConfirmCardTitle>
          <LinkRow>
            <LinkField>
              <WebIcon
                label={t('partner_landing.confirm.link_icon_label')}
                width={18}
                color={theme.color.text.primary}
              />
              <LinkValue>{displayLink(accessUrl)}</LinkValue>
            </LinkField>
            <LinkActions>
              <Tooltip
                text={
                  copied
                    ? t('partner_landing.confirm.copied')
                    : t('partner_landing.confirm.copy')
                }
                trigger={
                  <div>
                    <Button
                      type="button"
                      variation={ButtonVariations.Circle}
                      appearance={ButtonAppearance.Secondary}
                      borderColor={theme.color.text.link}
                      color={theme.color.text.link}
                      size={ButtonSizes.Medium}
                      onClick={handleCopy}
                    >
                      {copied ? (
                        <TickIcon
                          label={t('partner_landing.confirm.copied')}
                          width={16}
                          height={16}
                          color={theme.color.text.success}
                        />
                      ) : (
                        <CopyIcon
                          label={t('partner_landing.confirm.copy')}
                          width={16}
                          height={16}
                        />
                      )}
                    </Button>
                  </div>
                }
              />
              <Link
                href={accessUrl}
                target="_blank"
                rel="noopener noreferrer"
                buttonAppearance={ButtonAppearance.Primary}
                buttonSize={ButtonSizes.Medium}
              >
                {t('partner_landing.confirm.open_link')}
              </Link>
            </LinkActions>
          </LinkRow>
          <ConfirmCardText>
            {t('partner_landing.confirm.link_help')}
          </ConfirmCardText>
        </ConfirmCard>

        <ConfirmCard>
          <ConfirmCardTitle>
            {t('partner_landing.confirm.calendar_title')}
          </ConfirmCardTitle>
          <ConfirmCardText>
            {t('partner_landing.confirm.calendar_lead')}
          </ConfirmCardText>
          <CalendarOptions
            openLabel={t('partner_landing.confirm.calendar_open')}
            options={CALENDAR_OPTIONS.map(({ key, Icon, open }) => ({
              key,
              Icon,
              title: t(`partner_landing.confirm.calendar_${key}`),
              subtitle: t(`partner_landing.confirm.calendar_${key}_sub`),
              onClick: () => open(calendarEvent),
            }))}
          />
        </ConfirmCard>
      </ConfirmCards>

      <InfoBarWrap>
        <InfoBar>
          <InfoBarCopy>
            <BellIcon
              label={t('partner_landing.confirm.email_icon_label')}
              width={22}
              color={theme.color.text.primary}
            />
            <InfoBarText>{t('partner_landing.confirm.email_note')}</InfoBarText>
          </InfoBarCopy>
          <InfoBarSupport>
            <MailIcon
              label={t('partner_landing.support_icon_label')}
              width={16}
              color={theme.color.text.tertiary}
            />
            <InfoBarText>
              {t('partner_landing.confirm.support_prompt')}{' '}
              <Link href={`mailto:${SUPPORT_EMAIL}`} textType={TextTypes.Body5}>
                {SUPPORT_EMAIL}
              </Link>
            </InfoBarText>
          </InfoBarSupport>
        </InfoBar>
      </InfoBarWrap>
    </ConfirmPage>
  );
};

export default PartnerConfirmation;
