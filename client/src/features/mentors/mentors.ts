import type {
  AvailabilitySlot,
  Interest,
  Level,
  MentorSettings,
  Profile,
  ProfileInterest,
  Recommendation,
} from '../../module_bindings/types';
import { useInterests, useMentorSettings, useProfileInterests, useProfiles, useRecommendations, useSlots } from '../../lib/data';
import { joinWords, matchesSearch } from '../../lib/words';

/** A mentor with everything a card shows, joined from six tables. */
export type Mentor = {
  profile: Profile;
  interests: string[];
  isAccepting: boolean;
  nextSlot?: AvailabilitySlot;
  /** Only for students who are signed in: how well the server says this mentor fits, and why. */
  recommendation?: Recommendation;
};

type MentorTables = {
  profiles: readonly Profile[];
  interests: readonly Interest[];
  profileInterests: readonly ProfileInterest[];
  settings: readonly MentorSettings[];
  slots: readonly AvailabilitySlot[];
  recommendations: readonly Recommendation[];
};

/** Names of each person's interests, by user id. */
export function interestsByUser(interests: readonly Interest[], profileInterests: readonly ProfileInterest[]) {
  const names = new Map(interests.map(({ id, name }) => [id, name]));
  const byUser = new Map<bigint, string[]>();
  for (const { userId, interestId } of profileInterests) {
    const name = names.get(interestId);
    if (name) byUser.set(userId, [...(byUser.get(userId) ?? []), name]);
  }
  return byUser;
}

/** Free times that have not started yet, soonest first. */
export const openSlots = (slots: readonly AvailabilitySlot[], mentorId: bigint, now = new Date()) =>
  slots
    .filter((slot) => slot.mentorId === mentorId && !slot.booked && slot.startsAt.toDate() > now)
    .sort((a, b) => a.startsAt.toDate().getTime() - b.startsAt.toDate().getTime());

export function buildMentors(tables: MentorTables, now = new Date()): Mentor[] {
  const interests = interestsByUser(tables.interests, tables.profileInterests);
  return tables.profiles
    .filter((profile) => profile.role.tag === 'Mentor')
    .map((profile) => ({
      profile,
      interests: interests.get(profile.userId) ?? [],
      isAccepting: tables.settings.find((s) => s.userId === profile.userId)?.accepting ?? false,
      nextSlot: openSlots(tables.slots, profile.userId, now)[0],
      recommendation: tables.recommendations.find((r) => r.mentorId === profile.userId),
    }));
}

export function useMentors() {
  const profiles = useProfiles();
  const interests = useInterests();
  const profileInterests = useProfileInterests();
  const settings = useMentorSettings();
  const slots = useSlots();
  const recommendations = useRecommendations();
  const mentors = buildMentors({
    profiles: profiles.rows,
    interests: interests.rows,
    profileInterests: profileInterests.rows,
    settings: settings.rows,
    slots: slots.rows,
    recommendations: recommendations.rows,
  });
  return { mentors, isReady: profiles.isReady };
}

export const LEVELS: Record<Level['tag'], string> = {
  HighSchool: 'High school',
  College: 'College',
  Professional: 'Professional',
};

export type MentorFilters = { q: string; level: string; open: string; interests: string; sort: string };
export const NO_FILTERS: MentorFilters = { q: '', level: '', open: '', interests: '', sort: 'match' };

const sharedCount = (mentor: Mentor, picked: string[]) => mentor.interests.filter((i) => picked.includes(i)).length;
const slotTime = (mentor: Mentor) => mentor.nextSlot?.startsAt.toDate().getTime() ?? Infinity;

/** Best match: most picked interests, then the server's score, then who is taking requests, then rating. */
const SORTS: Record<string, (a: Mentor, b: Mentor, picked: string[]) => number> = {
  match: (a, b, picked) =>
    sharedCount(b, picked) - sharedCount(a, picked) ||
    (b.recommendation?.score ?? 0) - (a.recommendation?.score ?? 0) ||
    Number(b.isAccepting) - Number(a.isAccepting) ||
    b.profile.avgRatingX10 - a.profile.avgRatingX10,
  rating: (a, b) => b.profile.avgRatingX10 - a.profile.avgRatingX10,
  soonest: (a, b) => (slotTime(a) === slotTime(b) ? 0 : slotTime(a) - slotTime(b)),
};

export function filterMentors(mentors: Mentor[], filters: MentorFilters, picked: string[]): Mentor[] {
  return mentors
    .filter(({ profile, interests, isAccepting }) => {
      const text = [profile.displayName, profile.headline, profile.field, profile.org, ...interests].join(' ');
      return (
        matchesSearch(text, filters.q) &&
        (!filters.level || profile.level.tag === filters.level) &&
        (!filters.open || isAccepting) &&
        (picked.length === 0 || interests.some((interest) => picked.includes(interest)))
      );
    })
    .sort((a, b) => (SORTS[filters.sort] ?? SORTS.match)(a, b, picked));
}

/** Why this mentor fits: what they share with the picked interests, or else the server's reason. */
export function reasonFor(mentor: Mentor, picked: string[]): string | undefined {
  const shared = mentor.interests.filter((interest) => picked.includes(interest));
  return shared.length > 0 ? `Shares ${joinWords(shared)}.` : mentor.recommendation?.reason;
}
