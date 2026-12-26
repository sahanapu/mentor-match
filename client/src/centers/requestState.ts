import type { Member } from "../lib/live";

/** The newest request between this student and a mentor. */
export function latestRequest(live: Member, mentorId: bigint) {
  return live.requests
    .filter((r) => r.mentorId === mentorId && r.studentId === live.me.id)
    .reduce<(typeof live.requests)[number] | undefined>(
      (a, b) => (a && a.id > b.id ? a : b),
      undefined,
    );
}
