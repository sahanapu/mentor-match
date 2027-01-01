/** Dates and times, always shown in the reader's own time zone. */
import { Timestamp } from "spacetimedb";

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat("en-US", options);
const clock = format({ hour: "numeric", minute: "2-digit" });
const day = format({ month: "short", day: "numeric" });
const date = format({ weekday: "short", month: "short", day: "numeric" });
const full = format({
  weekday: "short",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
});

export const ms = (time: Timestamp) => time.toDate().getTime();
/** "4:30 PM" */
export const showClock = (time: Timestamp) => clock.format(time.toDate());
/** "Jan 7" */
export const showDay = (time: Timestamp) => day.format(time.toDate());
/** "Thu, Jan 7" */
export const showDate = (time: Timestamp) => date.format(time.toDate());
/** "Thu, Jan 7, 4:30 PM" */
export const showTime = (time: Timestamp) => full.format(time.toDate());

const midnight = (at: number) => new Date(at).setHours(0, 0, 0, 0);

/** Calendar days from now: 0 is today, 1 is tomorrow. */
export const daysAway = (time: Timestamp, now: number) =>
  Math.round((midnight(ms(time)) - midnight(now)) / DAY);

/** "Today · 4:30 PM", "Tomorrow · 4:30 PM" or "Jan 7 · 4:30 PM" */
export function showSoon(time: Timestamp, now: number) {
  const days = daysAway(time, now);
  const label = days === 0 ? "Today" : days === 1 ? "Tomorrow" : showDay(time);
  return label + " · " + showClock(time);
}

/** "Closed", "Due today", "1 day left" or "6 days left" */
export function showDeadline(time: Timestamp, now: number) {
  if (ms(time) <= now) return "Closed";
  const days = daysAway(time, now);
  if (days === 0) return "Due today";
  return days === 1 ? "1 day left" : days + " days left";
}

/** Midnight on the Monday of the week that a moment falls in. */
export function weekOf(at: number) {
  const date = new Date(midnight(at));
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  return date.getTime();
}

/** Turn the value of a `datetime-local` input into a server time. */
export function fromInput(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("Choose a date and time.");
  return Timestamp.fromDate(date);
}

/** 11:59 PM on that day, when most deadlines are. */
export const endOfDay = (at: number) => new Date(at).setHours(23, 59, 0, 0);

/** The value a `datetime-local` input needs, in local time. */
export function toInput(at: number) {
  const date = new Date(at);
  return new Date(at - date.getTimezoneOffset() * MINUTE)
    .toISOString()
    .slice(0, 16);
}
