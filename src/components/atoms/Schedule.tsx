import { useMemo } from 'react';

import {
  ButtonSizes,
  CalendarIcon,
  ClockIcon,
  pixelate,
  Text,
  TextTypes,
  Tooltip,
} from '@a-little-world/little-world-design-system';
import { useTranslation } from 'react-i18next';
import styled, { css } from 'styled-components';

import { formatDate, formatEventTime } from '../../helpers/date';
import {
  nextSessionPerSeries,
  type ScheduleSession,
} from '../../helpers/schedule';
import { calendarRecurrenceFor } from '../../helpers/seriesCalendar';
import AddToCalendarButton from './AddToCalendarButton';
import FrequencyTag from './FrequencyTag';

export type { ScheduleSession } from '../../helpers/schedule';

export type ScheduleProps = {
  title: string;
  description?: string;
  sessions: ScheduleSession[];
  /** When set, the session list scrolls instead of growing the card. */
  listMaxHeight?: number;
  addToCalendar?: {
    title: string;
    description: string;
    link: string;
    frequency: string;
    durationInMinutes?: number;
    size?: ButtonSizes;
  };
};

const Wrapper = styled.div`
  background: ${({ theme }) => theme.color.surface.primary};
  border: 1px solid ${({ theme }) => theme.color.border.subtle};
  border-radius: ${({ theme }) => theme.radius.small};
  padding: ${({ theme }) => theme.spacing.small};
  box-shadow: 1px 2px 5px rgb(0 0 0 / 7%);

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      padding: ${theme.spacing.small};
    }
  `}
`;

const Title = styled(Text)`
  margin-bottom: ${({ theme }) => theme.spacing.xxsmall};
  color: ${({ theme }) => theme.color.text.heading};
`;

const Description = styled(Text)`
  margin-bottom: ${({ theme }) => theme.spacing.xxxsmall};
`;

// The list owns the columns and every row uses them through subgrid, so dates, times and
// tags line up across rows instead of each row sizing its own.
const SessionList = styled.div<{ $maxHeight?: number }>`
  display: grid;
  grid-template-columns:
    max-content max-content minmax(max-content, 1fr)
    max-content;
  column-gap: ${({ theme }) => theme.spacing.small};
  row-gap: ${({ theme }) => theme.spacing.xxsmall};

  ${({ $maxHeight }) =>
    $maxHeight &&
    css`
      max-height: ${pixelate($maxHeight)};
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    `}
`;

const SessionRow = styled.div`
  display: flex;
  grid-column: 1 / -1;
  align-items: center;
  justify-content: space-between;
  gap: ${({ theme }) => theme.spacing.small};
  padding: ${({ theme }) => theme.spacing.xsmall};
  background: ${({ theme }) => theme.color.surface.secondary};
  border-radius: ${({ theme }) => theme.radius.small};
  transition: background 0.15s ease;

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      align-items: center;
      padding: ${theme.spacing.xsmall} ${theme.spacing.small};
    }
  `}
`;

const EmptyText = styled(Text)`
  grid-column: 1 / -1;
`;

/** The tag takes the remaining width and sits against the calendar button. */
const RowFrequencyTag = styled(FrequencyTag)`
  justify-self: end;
`;

/** The add-to-calendar button is always the last column. */
const CalendarCell = styled.div``;

const SessionDate = styled(Text)`
  color: ${({ theme }) => theme.color.text.primary};
`;

// Icon and text together in one column, for both the date and the time.
const IconLabel = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
`;

const SessionTime = styled(Text)`
  color: ${({ theme }) => theme.color.text.secondary};
`;

const DateTimeColumn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.xxxsmall};

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.small}) {
      flex-direction: row;
      gap: ${theme.spacing.small};
    }
  `}
`;

const FrequencyColumn = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xxsmall};
  min-width: 0;

  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      gap: ${theme.spacing.small};
    }
  `}
`;

const IconWrap = styled.span`
  display: flex;
  align-items: center;
  color: ${({ theme }) => theme.color.text.secondary};
`;

export function Schedule({
  title,
  description,
  sessions,
  listMaxHeight,
  addToCalendar,
}: ScheduleProps) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const rows = useMemo(() => nextSessionPerSeries(sessions), [sessions]);
  // Each row's series as one recurring calendar event, from that session on.
  const calendarByRow = useMemo(
    () => rows.map(row => calendarRecurrenceFor(row, sessions)),
    [rows, sessions],
  );
  return (
    <Wrapper>
      <Title bold type={TextTypes.Heading6}>
        {title}
      </Title>
      {description && (
        <Description type={TextTypes.Body5}>{description}</Description>
      )}
      <SessionList $maxHeight={listMaxHeight}>
        {rows.length === 0 ? (
          <EmptyText>{t('random_calls.schedule_empty')}</EmptyText>
        ) : (
          rows.map((session, index) => {
            const start = new Date(session.start_time);
            const end = new Date(session.end_time);
            const dateLabel = formatDate(start, 'EEE d MMM', locale);
            const timeLabel = formatEventTime(start, end);
            const calendar = calendarByRow[index];
            const date = (
              <IconLabel>
                <IconWrap>
                  <CalendarIcon width={16} height={16} aria-hidden />
                </IconWrap>
                <SessionDate tag="span">{dateLabel}</SessionDate>
              </IconLabel>
            );
            const time = (
              <IconLabel>
                <IconWrap>
                  <ClockIcon width={16} height={16} aria-hidden />
                </IconWrap>
                <SessionTime tag="span">{timeLabel}</SessionTime>
              </IconLabel>
            );
            const calendarButton = addToCalendar && (
              <CalendarCell>
                <Tooltip
                  text={t('add_to_calendar')}
                  trigger={
                    <div>
                      <AddToCalendarButton
                        size={addToCalendar.size ?? ButtonSizes.Small}
                        calendarEvent={{
                          title: addToCalendar.title,
                          description: addToCalendar.description,
                          frequency: calendar.recurrence
                            ? calendar.frequency
                            : addToCalendar.frequency,
                          recurrence: calendar.recurrence,
                          startDate: start,
                          endDate: end,
                          durationInMinutes:
                            addToCalendar.durationInMinutes ?? 60,
                          link: addToCalendar.link,
                        }}
                      />
                    </div>
                  }
                />
              </CalendarCell>
            );
            return (
              <SessionRow key={session.start_time ?? index}>
                <DateTimeColumn>
                  {date}
                  {time}
                </DateTimeColumn>
                <FrequencyColumn>
                  <RowFrequencyTag frequency={session.frequency} />
                  {calendarButton}
                </FrequencyColumn>
              </SessionRow>
            );
          })
        )}
      </SessionList>
    </Wrapper>
  );
}
