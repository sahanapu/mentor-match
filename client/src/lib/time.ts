import type { Timestamp } from 'spacetimedb';

const DAY_MS = 86_400_000;

const dayAndTime = new Intl.DateTimeFormat('en-US', {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});
const clock = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' });
const dayOnly = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

/** "Thu, Jan 7, 4:30 PM" in the reader's own time zone. */
export const showTime = (time: Timestamp) => dayAndTime.format(time.toDate());

/** "4:30 PM". */
export const showClock = (time: Timestamp) => clock.format(time.toDate());

/** "Jan 7". */
export const showDay = (time: Timestamp) => dayOnly.format(time.toDate());

const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();

/** Calendar days from today: 0 is today, 1 is tomorrow, -1 is yesterday. */
export const daysFromToday = (time: Timestamp, now = new Date()) =>
  Math.round((midnight(time.toDate()) - midnight(now)) / DAY_MS);

/** "Today", "Tomorrow", "In 6 days", or the date once it is far away. "Closed" after it passes. */
export function showDeadline(time: Timestamp, now = new Date()): string {
  if (time.toDate() < now) return 'Closed';
  const days = daysFromToday(time, now);
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  return days <= 30 ? `In ${days} days` : showDay(time);
}
