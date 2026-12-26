/** My Progress: profile completion, weekly streak, and the level of each campus building. */
import type { Member } from "./live";
import { ms, weekOf } from "./time";

/** Things done to reach level 2 and level 3 of a building. */
export const LEVELS = [1, 3];

export const levelFor = (count: number) =>
  1 + LEVELS.filter((needed) => count >= needed).length;

/** How many more until the next level, or 0 at the top. */
export const toNextLevel = (count: number) => {
  const next = LEVELS.find((needed) => count < needed);
  return next === undefined ? 0 : next - count;
};

/** What each building counts, in the order of `places`. */
export function counts(live: Member) {
  const mine = (row: { authorId: bigint }) => row.authorId === live.me.id;
  const hosted = live.competitions.filter((c) => c.hostId === live.me.id);
  const posted = live.externships.filter((e) => e.companyId === live.me.id);
  return [
    live.requests.filter((r) => ["Accepted", "Ended"].includes(r.status.tag))
      .length,
    live.role === "Student"
      ? live.mySubmissions.filter((s) => s.link).length
      : hosted.length + posted.length,
    live.bookings.filter((b) => b.status.tag === "Completed").length,
    live.posts.filter(mine).length + live.replies.filter(mine).length,
  ];
}

const countLabels = [
  ["accepted mentorship", "accepted mentorships"],
  ["competition project", "competition projects"],
  ["finished session", "finished sessions"],
  ["post or reply", "posts and replies"],
];

/** "1 finished session" or "3 finished sessions", in the order of `places`. */
export const showCount = (building: number, count: number) =>
  `${count} ${countLabels[building][count === 1 ? 0 : 1]}`;

/** What is done and what is left on someone's profile. */
export function profileSteps(live: Member): [string, boolean][] {
  const { profile, detail, resume, role } = live;
  const has = (text?: string) => !!text?.trim();
  const interests = live.tagsOf(live.me.id, "Interest").length > 0;
  const skills = live.tagsOf(live.me.id, "Skill").length > 0;
  if (role === "Student")
    return [
      ["Write a headline", has(profile.headline)],
      ["Add your school", has(profile.org)],
      ["Add your interests", interests],
      ["Add your skills", skills],
      ["Share your career goals", has(detail?.careerGoals)],
      ["Describe your project", has(detail?.project)],
      ["Upload your résumé", has(resume?.text)],
    ];
  const about: [string, boolean][] = [
    ["Write a headline", has(profile.headline)],
    ["Add your organization", has(profile.org)],
    ["Add your field", has(profile.field)],
    ["Write a bio", has(detail?.bio)],
  ];
  if (role === "Mentor")
    about.push(
      ["Add your interests", interests],
      ["Add your skills", skills],
      ["Open a time", live.slots.some((s) => s.mentorId === live.me.id)],
    );
  return about;
}

export const percentDone = (steps: [string, boolean][]) =>
  Math.round((100 * steps.filter(([, done]) => done).length) / steps.length);

/** Every moment this person did something, for the streak. */
export function activity(live: Member) {
  const mine = live.me.id;
  return [
    ...live.requests
      .filter((r) => r.studentId === mine)
      .map((r) => r.createdAt),
    ...live.messages.filter((m) => m.senderId === mine).map((m) => m.sentAt),
    ...live.bookings
      .filter((b) => b.status.tag === "Completed")
      .map((b) => b.startsAt),
    ...live.mySubmissions.map((s) => s.createdAt),
    ...live.myApplications.map((a) => a.createdAt),
    ...live.attempts.map((a) => a.createdAt),
    ...live.posts.filter((p) => p.authorId === mine).map((p) => p.createdAt),
    ...live.replies.filter((r) => r.authorId === mine).map((r) => r.createdAt),
  ].map(ms);
}

/**
 * Weeks in a row with something done, counting back from this week. A quiet current week
 * does not break the streak, because it is not over yet.
 */
export function weekStreak(times: number[], now: number) {
  const active = new Set(times.map(weekOf));
  // Step back to a point inside the week before. Six hours covers a clock change.
  const before = (week: number) => weekOf(week - 6 * 3_600_000);
  let week = weekOf(now);
  if (!active.has(week)) week = before(week);
  let streak = 0;
  while (active.has(week)) {
    streak += 1;
    week = before(week);
  }
  return streak;
}
