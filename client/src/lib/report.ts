/** The math behind the admin charts. */
import { Timestamp } from "spacetimedb";
import type { WeekReport } from "../module_bindings/types";
import { DAY, ms } from "./time";

const WEEK = 7 * DAY;

/** The Monday, at midnight UTC, of the week a moment falls in. The server counts the same way. */
export function utcMonday(at: number) {
  const days = Math.floor(at / DAY);
  // Day 0 (Jan 1, 1970) was a Thursday, three days after a Monday.
  return (days - ((days + 3) % 7)) * DAY;
}

const quiet = (start: number): WeekReport => ({
  weekStart: Timestamp.fromDate(new Date(start)),
  students: 0,
  mentors: 0,
  companies: 0,
  requestsSent: 0,
  requestsAccepted: 0,
  sessionsCompleted: 0,
  ratings: [0, 0, 0, 0, 0],
});

/** The last `count` weeks, oldest first. The server leaves out quiet weeks, so add them back. */
export function lastWeeks(
  weeks: readonly WeekReport[],
  count: number,
  now: number,
) {
  const found = new Map(weeks.map((week) => [ms(week.weekStart), week]));
  const last = utcMonday(now);
  return Array.from({ length: count }, (_, i) => {
    const start = last - (count - 1 - i) * WEEK;
    return found.get(start) ?? quiet(start);
  });
}

export const sum = (numbers: readonly number[]) =>
  numbers.reduce((total, n) => total + n, 0);

/** How many reviews gave each number of stars, from one star to five. */
export const starCounts = (weeks: readonly WeekReport[]) =>
  [0, 1, 2, 3, 4].map((i) => sum(weeks.map((week) => week.ratings[i] ?? 0)));

/** The average number of stars, or undefined when there are no reviews. */
export function averageStars(counts: readonly number[]) {
  const reviews = sum(counts);
  if (!reviews) return undefined;
  return sum(counts.map((count, i) => count * (i + 1))) / reviews;
}

/** Round numbers for the side of a chart, from 0 to at least `max`: 0, 5, 10, 15. */
export function ticks(max: number) {
  let step = 1;
  // 1, 2, 5, 10, 20, 50, 100 and so on, until four steps are enough.
  for (let i = 0; step * 4 < max; i++)
    step = [2, 5, 10][i % 3] * 10 ** Math.floor(i / 3);
  const top = Math.max(1, Math.ceil(max / step));
  return Array.from({ length: top + 1 }, (_, i) => i * step);
}
