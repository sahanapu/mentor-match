import { Timestamp } from 'spacetimedb';
import { expect, test } from 'vitest';
import { daysFromToday, showDeadline } from './time';

const now = new Date(2027, 0, 5, 22, 0);
const on = (month: number, day: number, hour = 23, minute = 59) =>
  Timestamp.fromDate(new Date(2027, month, day, hour, minute));

test('days are counted by the calendar, not by 24 hours', () => {
  expect(daysFromToday(on(0, 6, 1, 0), now)).toBe(1);
  expect(daysFromToday(on(0, 5), now)).toBe(0);
  expect(daysFromToday(on(0, 4), now)).toBe(-1);
});

test('daylight saving does not shift the count', () => {
  expect(daysFromToday(Timestamp.fromDate(new Date(2027, 2, 15, 9)), new Date(2027, 2, 13, 9))).toBe(2);
});

test('deadlines read as plain words', () => {
  expect(showDeadline(on(0, 5), now)).toBe('Today');
  expect(showDeadline(on(0, 6), now)).toBe('Tomorrow');
  expect(showDeadline(on(0, 15), now)).toBe('In 10 days');
  expect(showDeadline(on(5, 1), now)).toBe('Jun 1');
  expect(showDeadline(on(0, 5, 21), now)).toBe('Closed');
});
