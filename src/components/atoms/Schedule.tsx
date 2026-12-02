import { useMemo } from 'react';

import {
  ButtonSizes,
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

// Flat on small screens: it already sits inside a bordered panel there.
const Wrapper = styled.div`
  ${({ theme }) => css`
    @media (min-width: ${theme.breakpoints.medium}) {
      background: ${theme.color.surface.primary};
      border: 1px solid ${theme.color.border.subtle};
      border-radius: ${theme.radius.small};
      padding: ${theme.spacing.small};
      box-shadow: 1px 2px 5px rgb(0 0 0 / 7%);
    }
  `}
`;

const Title = styled(Text)`
  margin-bottom: ${({ theme }) => theme.spacing.xxsmall};
  color: ${({ theme }) => theme.color.text.heading};
`;

const Description = styled(Text)`
  margin-bottom: ${({ theme }) => theme.spacing.xsmall};
`;

const SessionList = styled.div<{ $maxHeight?: number }>`
  display: flex;
  flex-direction: column;
  gap: ${({ theme }) => theme.spacing.xxsmall};

  ${({ $maxHeight }) =>
    $maxHeight &&
    css`
      max-height: ${pixelate($maxHeight)};
      overflow-y: auto;
      -webkit-overflow-scrolling: touch;
    `}
`;

const Empty = styled(Text)`
  padding: ${({ theme }) => theme.spacing.small}
    ${({ theme }) => theme.spacing.xxsmall};
  color: ${({ theme }) => theme.color.text.tertiary};
  text-align: center;
`;

const SessionRow = styled.div`
  display: flex;
  align-items: center;
  gap: ${({ theme }) => theme.spacing.xsmall};
  padding: ${({ theme }) => theme.spacing.xsmall};
  background: ${({ theme }) => theme.color.surface.secondary};
  border-radius: ${({ theme }) => theme.radius.small};
`;

const DateTile = styled.div`
  display: flex;
  flex: none;
  flex-direction: column;
  align-items: center;
  width: 52px;
  padding: ${({ theme }) => theme.spacing.xxsmall} 0;
  background: ${({ theme }) => theme.color.surface.primary};
  border-radius: ${({ theme }) => theme.radius.xsmall};
  line-height: 1.1;
`;

const Weekday = styled(Text)`
  color: ${({ theme }) => theme.color.text.title};
  text-transform: uppercase;
`;

const Month = styled(Text)`
  color: ${({ theme }) => theme.color.text.tertiary};
`;

const SessionInfo = styled.div`
  display: flex;
  flex: 1;
  flex-direction: column;
  align-items: flex-start;
  gap: ${({ theme }) => theme.spacing.xxxsmall};
  min-width: 0;
`;

const Actions = styled.div`
  display: flex;
  flex: none;
  gap: ${({ theme }) => theme.spacing.xxsmall};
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
          <Empty>{t('random_calls.schedule_empty')}</Empty>
        ) : (
          rows.map((session, index) => {
            const start = new Date(session.start_time);
            const end = new Date(session.end_time);
            const calendar = calendarByRow[index];
            return (
              <SessionRow key={session.start_time ?? index}>
                <DateTile>
                  <Weekday tag="span" bold type={TextTypes.Body7}>
                    {formatDate(start, 'EEEEEE', locale)}
                  </Weekday>
                  <Text tag="span" bold type={TextTypes.Body4}>
                    {formatDate(start, 'd', locale)}
                  </Text>
                  <Month tag="span" type={TextTypes.Body7}>
                    {formatDate(start, 'MMM', locale)}
                  </Month>
                </DateTile>
                <SessionInfo>
                  <Text tag="span" bold>
                    {formatEventTime(start, end)}
                  </Text>
                  <FrequencyTag frequency={session.frequency} />
                </SessionInfo>
                <Actions>
                  {addToCalendar && (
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
                  )}
                </Actions>
              </SessionRow>
            );
          })
        )}
      </SessionList>
    </Wrapper>
  );
}
