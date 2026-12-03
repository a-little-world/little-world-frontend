import {
  differenceInCalendarDays,
  format,
  formatDistance,
  formatDuration as formatLength,
  startOfDay,
} from 'date-fns';
import { de, enGB } from 'date-fns/locale';

import { LANGUAGES } from '../constants/index';

const two = (n: number) => (n < 10 ? `0${n}` : n);

export const formatTime = (date: Date) =>
  `${two(date.getHours())}:${two(date.getMinutes())}`;

export const formatTimeRange = (start: Date, end: Date) =>
  `${formatTime(start)}–${formatTime(end)}`;

/** A length of time, such as "27 minutes" or "1 hour 3 minutes". */
export const formatMinutes = (minutes: number, locale: string) => {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const remainder = total % 60;
  let duration: { hours?: number; minutes?: number } = { minutes: total };
  if (hours > 0 && remainder > 0) duration = { hours, minutes: remainder };
  else if (hours > 0) duration = { hours };

  return formatLength(duration, {
    locale: locale === LANGUAGES.en ? enGB : de,
    zero: total === 0,
  });
};

/**
 * The wall-clock time of `date` in `timeZone`, as a Date whose local fields hold it.
 * Only for display: pass the result to formatTime / formatDate / calendarDaysUntil.
 */
export const toTimeZone = (date: Date, timeZone: string) =>
  new Date(date.toLocaleString('en-US', { timeZone }));

/** Whole calendar days from today to `date` (negative if `date` is in the past). */
export const calendarDaysUntil = (date: Date, from: Date = new Date()) =>
  differenceInCalendarDays(startOfDay(date), startOfDay(from));

export const formatEventTime = (date1: Date, date2?: Date) => {
  if (!date2) return formatTime(date1);
  return `${formatTime(date1)} - ${formatTime(date2)}`;
};

export const formatDate = (
  date: Date,
  formatStr = 'cccc, LLLL do', // eslint-disable-line default-param-last
  locale: string,
) =>
  format(date, formatStr, {
    locale: locale?.startsWith(LANGUAGES.en) ? enGB : de,
  });

export const formatMessageDate = (
  date: Date,
  locale: string,
  t: any,
): string => {
  const now = startOfDay(new Date());
  const messageDate = startOfDay(date);
  const diffInDays = Math.floor(
    (now.getTime() - messageDate.getTime()) / (1000 * 60 * 60 * 24),
  );
  const isCurrentYear = date.getFullYear() === now.getFullYear();

  if (diffInDays === 0) {
    return t('chat.today');
  }
  if (diffInDays === 1) {
    return t('chat.yesterday');
  }
  if (diffInDays < 7) {
    return formatDate(date, 'EEEE', locale); // weekday: 'short'
  }
  if (isCurrentYear) {
    return formatDate(date, 'EEE d MMM', locale); // "Thurs 10 May"
  }
  return formatDate(date, 'd MMM yyyy', locale); // "26 Nov 2024"
};

export const formatTimeDistance = (
  from: Date | string | number,
  to: Date | string | number,
  locale: string,
  isPast?: boolean,
) => {
  let safeFrom = from;
  let safeTo = to;

  if (isPast) {
    // Convert inputs to Date objects if they aren't already
    const fromDate = from instanceof Date ? from : new Date(from);
    const toDate = to instanceof Date ? to : new Date(to);
    // Prevent clock synchronisation issues between server and client
    safeFrom = new Date(Math.min(fromDate.getTime(), toDate.getTime()));
    safeTo = new Date(Math.max(fromDate.getTime(), toDate.getTime()));
  }

  return formatDistance(safeFrom, safeTo, {
    addSuffix: true,
    locale: locale === LANGUAGES.en ? enGB : de,
  });
};

export function addMinutesToDate(date: Date, minutes: number) {
  const MINUTE_IN_MS = 60 * 1000;
  return new Date(date.getTime() + minutes * MINUTE_IN_MS);
}

export function getEndTime(
  startDate: Date,
  durationInMinutes: number,
  endDate?: Date,
) {
  if (endDate) {
    return endDate;
  }
  return addMinutesToDate(startDate, durationInMinutes);
}

export function formatDateForCalendarUrl(date: Date) {
  return date.toISOString().replace(/-|:|\.\d+/g, '');
}

export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${minutes}:${two(remainingSeconds)}`;
}

/** Minimum age required to create a Little World account. */
export const SIGNUP_MINIMUM_AGE = 18;

/**
 * Latest birth year allowed for year-only signup fields.
 * Uses today's date so the cutoff advances automatically each year.
 */
export function maxBirthYearForMinimumAge(
  minimumAge = SIGNUP_MINIMUM_AGE,
  asOf: Date = new Date(),
): number {
  const cutoff = new Date(asOf);
  cutoff.setFullYear(asOf.getFullYear() - minimumAge);
  return cutoff.getFullYear();
}
