import { Timestamp } from 'spacetimedb';

/** A time some days from today, so the sample data never goes stale. */
export function at(daysFromNow: number, hour: number, minute = 0): Timestamp {
  const now = new Date();
  return Timestamp.fromDate(new Date(now.getFullYear(), now.getMonth(), now.getDate() + daysFromNow, hour, minute));
}
