import type { Externship } from '../../module_bindings/types';
import {
  useExternships,
  useInterests,
  useMyAccount,
  useProfileInterests,
  useProfiles,
} from '../../lib/data';
import { matchesSearch } from '../../lib/words';
import { interestsByUser } from '../mentors/mentors';

export type Listing = { externship: Externship; company: string; matchesMe: boolean };

/** Interests of the person who is signed in, in lowercase. Empty when nobody is. */
export function useMyInterests(): string[] {
  const account = useMyAccount().rows[0];
  const byUser = interestsByUser(useInterests().rows, useProfileInterests().rows);
  return (account && byUser.get(account.id)) ?? [];
}

/** Externships people can still apply to, with the company's name. */
export function useOpenExternships() {
  const { rows, isReady } = useExternships();
  const profiles = useProfiles().rows;
  const myInterests = useMyInterests();
  const now = new Date();
  const listings: Listing[] = rows
    .filter(({ status, deadline }) => status.tag === 'Open' && deadline.toDate() > now)
    .map((externship) => ({
      externship,
      company: profiles.find((p) => p.userId === externship.companyId)?.displayName ?? '',
      matchesMe: myInterests.includes(externship.field.toLowerCase()),
    }));
  return { listings, isReady };
}

export type ExternshipFilters = { q: string; fields: string; remote: string; sort: string };
export const NO_FILTERS: ExternshipFilters = { q: '', fields: '', remote: '', sort: 'match' };

const closesFirst = (a: Listing, b: Listing) =>
  a.externship.deadline.toDate().getTime() - b.externship.deadline.toDate().getTime();

const SORTS: Record<string, (a: Listing, b: Listing) => number> = {
  match: (a, b) => Number(b.matchesMe) - Number(a.matchesMe) || closesFirst(a, b),
  closing: closesFirst,
  shortest: (a, b) => a.externship.weeks - b.externship.weeks,
};

export function filterListings(listings: Listing[], filters: ExternshipFilters, fields: string[]): Listing[] {
  return listings
    .filter(
      ({ externship, company }) =>
        matchesSearch([externship.title, externship.description, externship.field, company].join(' '), filters.q) &&
        (!filters.remote || externship.remote) &&
        (fields.length === 0 || fields.includes(externship.field)),
    )
    .sort(SORTS[filters.sort] ?? SORTS.match);
}
