import { expect, test } from 'vitest';
import * as sample from '../../fixtures';
import { at } from '../../fixtures/at';
import { buildMentors, filterMentors, NO_FILTERS, openSlots, reasonFor } from './mentors';

const mentors = buildMentors({
  profiles: sample.profiles,
  interests: sample.interests,
  profileInterests: sample.profileInterests,
  settings: sample.mentorSettings,
  slots: sample.slots,
  recommendations: sample.recommendations,
});
const names = (filters: Partial<typeof NO_FILTERS>, picked: string[] = []) =>
  filterMentors(mentors, { ...NO_FILTERS, ...filters }, picked).map((mentor) => mentor.profile.displayName);

test('only mentors are listed, not students, companies or admins', () => {
  expect(mentors).toHaveLength(10);
});

test('with nothing picked, the server’s own order comes first', () => {
  expect(names({}).slice(0, 3)).toEqual(['Leela Varma', 'Renata Cruz', 'Ada Quill']);
});

test('picked interests outrank the server’s score', () => {
  expect(names({}, ['climate', 'biology'])[0]).toBe('Joel Haskins');
  expect(names({}, ['medicine'])).toEqual(['Tomas Reyes']);
});

test('search, level and "taking requests" all narrow the list', () => {
  expect(names({ q: 'halden' })).toEqual(['Leela Varma']);
  expect(names({ level: 'College' })).toEqual(['Isaac Moyo']);
  expect(names({ open: '1' })).not.toContain('Curtis Boyd');
  expect(names({ open: '1' })).toHaveLength(8);
});

test('sorting by rating and by soonest open time', () => {
  expect(names({ sort: 'rating' })[0]).toBe('Tomas Reyes');
  expect(names({ sort: 'soonest' })[0]).toBe('Joel Haskins');
  expect(names({ sort: 'no-such-sort' })).toEqual(names({}));
});

test('the reason names shared interests, or falls back to the server’s reason', () => {
  const leela = mentors.find((mentor) => mentor.profile.displayName === 'Leela Varma')!;
  const owen = mentors.find((mentor) => mentor.profile.displayName === 'Owen Adeyemi')!;
  expect(reasonFor(leela, ['robotics', 'finance'])).toBe('Shares robotics.');
  expect(reasonFor(leela, [])).toBe('You share robotics, coding, and design.');
  expect(reasonFor(owen, [])).toBeUndefined();
});

test('open times leave out booked and past ones, soonest first', () => {
  const slot = (id: bigint, day: number, booked = false) => ({
    id,
    mentorId: 1n,
    startsAt: at(day, 9),
    endsAt: at(day, 10),
    booked,
  });
  const ids = openSlots([slot(1n, 5), slot(2n, -1), slot(3n, 2), slot(4n, 3, true)], 1n).map((s) => s.id);
  expect(ids).toEqual([3n, 1n]);
});
