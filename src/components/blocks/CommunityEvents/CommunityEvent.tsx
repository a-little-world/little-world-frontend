import { useMemo, useState } from 'react';

import {
  Button,
  ButtonAppearance,
  ButtonSizes,
  ButtonVariations,
  PhoneIcon,
  Text,
  TextTypes,
  Tooltip,
} from '@a-little-world/little-world-design-system';
import { groupBy } from 'lodash';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { useTheme } from 'styled-components';
import useSWR from 'swr';

import {
  getCommunityEventsEndpoint,
  UPCOMING_LOBBIES_ENDPOINT,
  USER_ENDPOINT,
} from '../../../api/endpoints';
import {
  fetchForumRooms,
  FORUM_ROOMS_ENDPOINT,
  type ForumRoom,
} from '../../../api/forum';
import { toBackendUrl } from '../../../api/helpers';
import { COMMUNITY_EVENT_FREQUENCIES } from '../../../constants/index';
import CustomPagination from '../../../CustomPagination';
import { formatDate, formatEventTime } from '../../../helpers/date';
import { calculateNextOccurrence, Event } from '../../../helpers/events';
import { type UpcomingLobbyItem } from '../../../helpers/randomCalls';
import { nextSessionPerSeries } from '../../../helpers/schedule';
import {
  calendarRecurrenceFor,
  type SeriesRecurrence,
} from '../../../helpers/seriesCalendar';
import useIsBelowBreakpoint from '../../../hooks/useIsBelowBreakpoint';
import placeholderImage from '../../../images/coffee.webp';
import randomCallsImage from '../../../images/random-calls-image.png';
import {
  getAppAbsoluteRoute,
  getAppRoute,
  getForumRoute,
  RANDOM_CALLS_ROUTE,
} from '../../../router/routes';
import AddToCalendarButton from '../../atoms/AddToCalendarButton';
import FrequencyTag from '../../atoms/FrequencyTag';
import PanelImage from '../../atoms/PanelImage';
import ShowMoreText from '../../atoms/ShowMoreText';
import {
  Buttons,
  DateText,
  DateTimeEvent,
  EventContainer,
  EventInfo,
  Events,
  EventsPagination,
  EventTitle,
  Main,
  Session,
  SessionActions,
  SessionDateTime,
  SessionFlex,
  Sessions,
  ShowMoreButton,
  TimeWithFrequency,
} from './styles';

type EventSession = {
  id?: string;
  startDate: Date;
  endDate?: Date;
  link: string;
  /** Set for scheduled sessions (Random Calls), one-off included; shown as a tag after the time. */
  frequency?: string;
  /** Adds the session's series to the calendar as one recurring event. */
  recurrence?: SeriesRecurrence;
};

interface GroupedEvent extends Omit<Event, 'frequency'> {
  /** Named on the image. Left out when the event has no single frequency. */
  frequency?: string;
  original_time?: string;
  sessions?: EventSession[];
  sessionDateFormat?: string;
  openInApp?: boolean;
  joinCtaLabel?: string;
  calendarLink?: string;
  /** Frequency of a single-session event, shown as a tag after its time. */
  sessionFrequency?: string;
  /** Calendar recurrence of a single-session event's series. */
  sessionRecurrence?: SeriesRecurrence;
}

interface CommunityEventProps extends GroupedEvent {
  _key: string;
  forumRoom?: ForumRoom;
}

function collateEvents(events: Event[]): GroupedEvent[] {
  const grouped = groupBy(events, e => e.group_id || `__${e.id}`);
  const result: GroupedEvent[] = [];

  Object.keys(grouped).forEach(key => {
    const group = grouped[key];
    const isGrouped = !key.startsWith('__');

    if (isGrouped) {
      const [first] = group;

      const sessions = group
        .map(event => {
          const nextOccurrence = calculateNextOccurrence(
            event.time,
            event.frequency,
            event.end_time,
          );
          // Calculate the correct end date by preserving the original duration
          let endDate: Date | undefined;
          if (event.end_time) {
            const originalStart = new Date(event.time);
            const originalEnd = new Date(event.end_time);
            const durationMs = originalEnd.getTime() - originalStart.getTime();
            endDate = new Date(nextOccurrence.getTime() + durationMs);
          }
          return {
            startDate: nextOccurrence,
            endDate,
            link: event.link,
          };
        })
        .sort((a, b) => {
          // Get day of week (0 = Sunday, 1 = Monday, ..., 6 = Saturday)
          const dayA = a.startDate.getDay();
          const dayB = b.startDate.getDay();

          // Convert to Monday-first week (0 = Monday, 6 = Sunday)
          const mondayFirstA = dayA === 0 ? 6 : dayA - 1;
          const mondayFirstB = dayB === 0 ? 6 : dayB - 1;

          // First sort by weekday
          const dayDiff = mondayFirstA - mondayFirstB;
          if (dayDiff !== 0) {
            return dayDiff;
          }

          // If same weekday, sort by time (hours and minutes)
          return a.startDate.getTime() - b.startDate.getTime();
        });

      const groupedEvent: GroupedEvent = {
        ...first,
        sessions,
      };

      result.push(groupedEvent);
    } else {
      // Single event without group_id
      const event = group[0];
      const nextOccurrence = calculateNextOccurrence(
        event.time,
        event.frequency,
        event.end_time,
      );
      // Calculate the correct end time by preserving the original duration
      let endTime: string | undefined;
      if (event.end_time) {
        const originalStart = new Date(event.time);
        const originalEnd = new Date(event.end_time);
        const durationMs = originalEnd.getTime() - originalStart.getTime();
        const newEndTime = new Date(nextOccurrence.getTime() + durationMs);
        endTime = newEndTime.toISOString();
      }
      result.push({
        ...event,
        original_time: event.time,
        time: nextOccurrence.toISOString(),
        end_time: endTime,
      });
    }
  });

  // Sort by next occurrence date, with grouped events pinned to last
  return result.sort((a, b) => {
    // If one has sessions and the other doesn't, sessions go last
    if (a.sessions && !b.sessions) return 1;
    if (!a.sessions && b.sessions) return -1;

    // If both are the same type, sort by next occurrence date
    let aNextDate: Date;
    let bNextDate: Date;

    if (a.sessions) {
      aNextDate = a.sessions[0].startDate; // Already sorted by date
    } else {
      aNextDate = new Date(a.time); // Already calculated next occurrence
    }

    if (b.sessions) {
      bNextDate = b.sessions[0].startDate;
    } else {
      bNextDate = new Date(b.time);
    }

    return aNextDate.getTime() - bNextDate.getTime();
  });
}

/**
 * Recurrence for the calendar. A scheduled session repeats only as far as its series does,
 * so without a series recurrence it is a single event, whatever the card's frequency.
 */
const calendarFrequency = (
  sessionFrequency: string | undefined,
  recurrence: SeriesRecurrence | undefined,
  eventFrequency: string | undefined,
) => {
  if (sessionFrequency !== undefined) {
    return recurrence ? sessionFrequency : COMMUNITY_EVENT_FREQUENCIES.once;
  }
  return eventFrequency ?? COMMUNITY_EVENT_FREQUENCIES.once;
};

const EventCtas = ({
  title,
  frequency,
  description,
  link,
  startDate,
  originalStartDate,
  endDate,
  sessions,
  sessionDateFormat = 'cccc',
  openInApp = false,
  joinCtaLabel,
  calendarLink,
  sessionFrequency,
  sessionRecurrence,
  forumRoom,
}: {
  title: string;
  description: string;
  link: string;
  startDate: Date;
  originalStartDate: Date;
  endDate?: Date;
  frequency?: string;
  sessions?: EventSession[];
  sessionDateFormat?: string;
  openInApp?: boolean;
  joinCtaLabel?: string;
  calendarLink?: string;
  sessionFrequency?: string;
  sessionRecurrence?: SeriesRecurrence;
  forumRoom?: ForumRoom;
}) => {
  const theme = useTheme();
  const navigate = useNavigate();
  const {
    t,
    i18n: { language },
  } = useTranslation();
  const now = new Date();
  const oneWeekMs = 7 * 24 * 60 * 60 * 1000;
  // Scheduled sessions (sessionFrequency set) show their date; "every week" is for
  // community events, which repeat without an end.
  const isWeeklyLabelInRange =
    !sessionFrequency &&
    frequency === COMMUNITY_EVENT_FREQUENCIES.weekly &&
    (originalStartDate.getTime() <= now.getTime() ||
      originalStartDate.getTime() - now.getTime() < oneWeekMs);
  const showWideSessionDate = sessionDateFormat !== 'cccc';
  const joinLabel = joinCtaLabel ?? t('community_events.join_call');
  const showJoinIcon = !joinCtaLabel;
  const eventCalendarLink = calendarLink ?? link;

  const isSmallScreen = useIsBelowBreakpoint(theme.breakpoints.small);

  const SESSIONS_COLLAPSED_COUNT = 5;
  const [sessionsExpanded, setSessionsExpanded] = useState(false);

  const onJoin = (sessionLink: string) => {
    if (openInApp) {
      navigate(sessionLink);
      return;
    }
    window.open(sessionLink, '_blank');
  };

  const forumButton = forumRoom ? (
    <Button
      appearance={ButtonAppearance.Secondary}
      onClick={() => navigate(getForumRoute(forumRoom.key))}
    >
      {forumRoom.new_count > 0
        ? t('forum.open_room_new', { count: forumRoom.new_count })
        : t('forum.open_room')}
    </Button>
  ) : null;

  if (sessions) {
    const hasMore = sessions.length > SESSIONS_COLLAPSED_COUNT;
    const visibleSessions = sessionsExpanded
      ? sessions
      : sessions.slice(0, SESSIONS_COLLAPSED_COUNT);
    // Scheduled sessions (Random Calls) all carry a frequency; grouped community events don't.
    const withFrequency = sessions.some(session => Boolean(session.frequency));
    // The frequency tag takes room from the date and time, so they drop a size whenever
    // tags are shown. Below large the tag sits above the buttons; on small screens the
    // date and time also stack in one column.
    const stackDateTime = withFrequency && isSmallScreen;

    return (
      <>
        <Sessions
          $wideDate={showWideSessionDate}
          $withFrequency={withFrequency}
          $stacked={stackDateTime}
        >
          {visibleSessions.map(session => (
            <Session key={session.id || session.link}>
              <SessionDateTime $stacked={stackDateTime}>
                <Text type={TextTypes.Body5} bold tag="span">
                  {formatDate(session.startDate, sessionDateFormat, language)}
                </Text>
                <Text
                  type={TextTypes.Body5}
                  bold
                  color={theme.color.text.heading}
                >
                  {formatEventTime(session.startDate, session.endDate)}
                </Text>
              </SessionDateTime>
              <SessionFlex>
                {withFrequency && (
                  <FrequencyTag frequency={session.frequency} />
                )}
                <SessionActions>
                  <Button
                    onClick={() => onJoin(session.link)}
                    variation={ButtonVariations.Circle}
                    size={ButtonSizes.Small}
                  >
                    <PhoneIcon
                      label={t('a11y.join_call')}
                      color={theme.color.surface.primary}
                      width={14}
                      height={14}
                    />
                  </Button>
                  <Tooltip
                    text={t('add_to_calendar')}
                    trigger={
                      <div>
                        <AddToCalendarButton
                          calendarEvent={{
                            title,
                            description,
                            frequency: calendarFrequency(
                              session.frequency,
                              session.recurrence,
                              frequency,
                            ),
                            recurrence: session.recurrence,
                            startDate: session.startDate,
                            endDate: session.endDate,
                            durationInMinutes: 60,
                            link: eventCalendarLink,
                          }}
                          size={ButtonSizes.Small}
                        />
                      </div>
                    }
                  />
                </SessionActions>
              </SessionFlex>
            </Session>
          ))}
          {hasMore && (
            <ShowMoreButton
              appearance={ButtonAppearance.Secondary}
              size={ButtonSizes.Small}
              onClick={() => setSessionsExpanded(prev => !prev)}
            >
              {sessionsExpanded
                ? t('community_events.show_less')
                : t('community_events.show_all')}
            </ShowMoreButton>
          )}
        </Sessions>
        {forumButton && <Buttons>{forumButton}</Buttons>}
      </>
    );
  }

  return (
    <>
      <DateTimeEvent>
        <DateText type={TextTypes.Heading5} bold>
          {isWeeklyLabelInRange
            ? t('community_events.every_week', {
                day: formatDate(startDate, 'EEEE', language),
              })
            : formatDate(startDate, 'cccc, do LLLL', language)}
        </DateText>
        <TimeWithFrequency>
          <Text type={TextTypes.Heading5} bold color={theme.color.text.heading}>
            {formatEventTime(startDate, endDate)}
          </Text>
          <FrequencyTag frequency={sessionFrequency} />
        </TimeWithFrequency>
      </DateTimeEvent>
      <Buttons>
        <Button onClick={() => onJoin(link)}>
          {showJoinIcon && (
            <PhoneIcon color={theme.color.text.button} width="20px" />
          )}
          {joinLabel}
        </Button>
        {forumButton}
        <Tooltip
          text={t('add_to_calendar')}
          trigger={
            <div>
              <AddToCalendarButton
                calendarEvent={{
                  title,
                  frequency: calendarFrequency(
                    sessionFrequency,
                    sessionRecurrence,
                    frequency,
                  ),
                  recurrence: sessionRecurrence,
                  description,
                  startDate,
                  endDate,
                  durationInMinutes: 60,
                  link: eventCalendarLink,
                }}
              />
            </div>
          }
        />
      </Buttons>
    </>
  );
};

function CommunityEvent({
  _key,
  id,
  frequency,
  description,
  image,
  title,
  time,
  original_time: originalTime,
  end_time: endTime,
  link,
  sessions,
  sessionDateFormat,
  openInApp,
  joinCtaLabel,
  calendarLink,
  sessionFrequency,
  sessionRecurrence,
  forumRoom,
}: CommunityEventProps) {
  const { t } = useTranslation();

  const startDate = new Date(time);
  const originalStartDate = new Date(originalTime || time);
  const endDate = endTime ? new Date(endTime) : undefined;

  return (
    <EventContainer id={id} key={_key}>
      <PanelImage
        src={image || placeholderImage}
        label={frequency ? t(`community_events.frequency_${frequency}`) : ''}
        alt=""
      />
      <Main>
        <EventInfo>
          <EventTitle type={TextTypes.Heading4}>{title}</EventTitle>
          <ShowMoreText text={description} />
        </EventInfo>
        <EventCtas
          title={title}
          description={description}
          link={link}
          startDate={startDate}
          originalStartDate={originalStartDate}
          endDate={endDate}
          frequency={frequency}
          sessions={sessions}
          sessionDateFormat={sessionDateFormat}
          openInApp={openInApp}
          joinCtaLabel={joinCtaLabel}
          calendarLink={calendarLink}
          sessionFrequency={sessionFrequency}
          sessionRecurrence={sessionRecurrence}
          forumRoom={forumRoom}
        />
      </Main>
    </EventContainer>
  );
}

function buildRandomCallsEvent(
  lobbies: UpcomingLobbyItem[],
  title: string,
  description: string,
  joinCtaLabel: string,
): GroupedEvent | null {
  if (lobbies.length === 0) return null;

  const randomCallsRoute = getAppRoute(RANDOM_CALLS_ROUTE);
  const randomCallsCalendarLink = getAppAbsoluteRoute(RANDOM_CALLS_ROUTE);
  // A recurring series is one row: its next session, tagged with its frequency.
  const sortedLobbies = nextSessionPerSeries(lobbies);
  const [firstLobby] = sortedLobbies;
  const frequencies = new Set(sortedLobbies.map(lobby => lobby.frequency));
  const [sharedFrequency] = frequencies;

  return {
    id: 'random-calls',
    // Only when every session shares it; mixed frequencies leave the image unlabelled.
    // Each session carries its own frequency and calendar recurrence.
    ...(frequencies.size === 1 && { frequency: sharedFrequency }),
    sessionFrequency: firstLobby.frequency,
    sessionRecurrence: calendarRecurrenceFor(firstLobby, lobbies).recurrence,
    description,
    image: randomCallsImage,
    title,
    time: firstLobby.start_time,
    end_time: firstLobby.end_time,
    link: randomCallsRoute,
    calendarLink: randomCallsCalendarLink,
    openInApp: true,
    joinCtaLabel,
    ...(sortedLobbies.length > 1 && {
      sessions: sortedLobbies.map(lobby => ({
        id: lobby.uuid,
        startDate: new Date(lobby.start_time),
        endDate: new Date(lobby.end_time),
        link: randomCallsRoute,
        frequency: lobby.frequency,
        recurrence: calendarRecurrenceFor(lobby, lobbies).recurrence,
      })),
      sessionDateFormat: 'EEE d MMM',
    }),
  };
}

function CommunityEvents() {
  const { t } = useTranslation();
  const [currentPage, setCurrentPage] = useState(1);
  const { data: events } = useSWR(getCommunityEventsEndpoint(currentPage));
  const { data: user } = useSWR(USER_ENDPOINT);
  // The card opens the Random Calls page, which only users with access can use (Home sends
  // everyone else back), so only they get it. The weekly events email follows the same rule.
  const hasRandomCallsAccess = user?.hasRandomCallsAccess ?? false;
  const { data: upcomingLobbies } = useSWR<UpcomingLobbyItem[]>(
    hasRandomCallsAccess ? UPCOMING_LOBBIES_ENDPOINT : null,
  );
  const { data: forumRooms } = useSWR<ForumRoom[]>(
    FORUM_ROOMS_ENDPOINT,
    fetchForumRooms,
  );
  const forumRoomsByGroup = useMemo(() => {
    const map = new Map<string, ForumRoom>();
    (forumRooms ?? []).forEach(room => {
      if (room.event_group_id) map.set(room.event_group_id, room);
    });
    return map;
  }, [forumRooms]);
  const groupedEvents = collateEvents(events?.results || []);
  // Rebuilt only when the lobbies or the language change: each row works out its
  // series' calendar recurrence, which is too much to repeat on every render.
  const randomCallsEvent = useMemo(
    () =>
      currentPage === 1
        ? buildRandomCallsEvent(
            upcomingLobbies ?? [],
            t('community_events.random_calls_title'),
            t('community_events.random_calls_description'),
            t('community_events.random_calls_cta'),
          )
        : null,
    [currentPage, upcomingLobbies, t],
  );

  const totalPages = events?.pages_total || 1;

  const onPageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo(0, 0);
  };

  return (
    <>
      <Events>
        {randomCallsEvent && (
          <CommunityEvent
            key={randomCallsEvent.id}
            _key={randomCallsEvent.id}
            {...randomCallsEvent}
          />
        )}
        {groupedEvents.map(eventData => (
          <CommunityEvent
            key={eventData.id}
            _key={eventData.id}
            {...eventData}
            image={toBackendUrl(eventData.image)}
            forumRoom={
              eventData.group_id
                ? forumRoomsByGroup.get(eventData.group_id)
                : undefined
            }
          />
        ))}
      </Events>
      {totalPages > 1 && (
        <EventsPagination>
          <CustomPagination
            totalPages={totalPages}
            currentPage={currentPage}
            onPageChange={onPageChange}
          />
        </EventsPagination>
      )}
    </>
  );
}

export default CommunityEvents;
