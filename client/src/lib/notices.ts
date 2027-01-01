/** The Notifications panel: what is waiting for this person, and what changed. */
import type { Member } from "./live";
import { places } from "../places";
import { seenAt } from "./chats";
import { hasMark } from "./objectives";
import { DAY, ms, showSoon } from "./time";

export type Notice = {
  id: string;
  title: string;
  detail: string;
  href: string;
  /** True when the person has to do something. */
  todo: boolean;
  at: number;
  /** True once they opened it, or read the chat it is about. */
  read: boolean;
};

const [hall, contests, conference] = places;

export function notices(
  live: Member,
  now: number,
  first = ms(live.me.createdAt),
): Notice[] {
  const { me, nameOf } = live;
  // Mentors have their own dashboard in place of the campus, so some links differ.
  const mentor = live.role === "Mentor";
  const list: Notice[] = [];
  const add = (
    todo: boolean,
    id: string,
    at: number,
    title: string,
    detail: string,
    href: string,
    read = hasMark(live, "AlertRead", id),
  ) => list.push({ id, title, detail, href, todo, at, read });

  add(
    false,
    "welcome",
    first,
    "Welcome to MentorshipMatch",
    mentor
      ? "Start by setting the hours students can book."
      : "Your first steps are in My Progress.",
    mentor ? "/dashboard?tab=availability" : "/dashboard?panel=progress",
  );
  for (const m of live.messages)
    if (m.senderId !== me.id)
      add(
        false,
        "message" + m.id,
        ms(m.sentAt),
        nameOf(m.senderId) + " sent you a message",
        m.body.slice(0, 100),
        "/centers/conferences?tab=messages&with=" + m.requestId,
        ms(m.sentAt) <= seenAt(live, m.requestId) ||
          hasMark(live, "AlertRead", "message" + m.id),
      );
  const mine = new Map(
    live.posts.filter((p) => p.authorId === me.id).map((p) => [p.id, p.title]),
  );
  for (const r of live.replies)
    if (r.authorId !== me.id && mine.has(r.postId))
      add(
        false,
        "reply" + r.id,
        ms(r.createdAt),
        nameOf(r.authorId) + " replied to your post",
        mine.get(r.postId)!,
        "/centers/conferences?tab=forum&item=" + r.postId,
      );
  for (const r of live.requests) {
    const other = nameOf(r.studentId === me.id ? r.mentorId : r.studentId);
    const page = "/centers/mentorship?tab=requests";
    const asked =
      (r.status.tag === "Pending" && r.mentorId === me.id) ||
      (r.status.tag === "Invited" && r.studentId === me.id);
    if (asked)
      add(
        true,
        "request" + r.id,
        ms(r.createdAt),
        r.status.tag === "Invited"
          ? other + " invited you to mentorship"
          : other + " asked for mentorship",
        "Accept or decline in " + hall,
        page,
      );
    else if (r.respondedAt && now - ms(r.respondedAt) < 14 * DAY) {
      const [title, detail, href] =
        r.status.tag === "Accepted"
          ? [
              "You and " + other + " are matched",
              "Book a session in " + conference,
              "/centers/conferences?tab=schedule&with=" + r.id,
            ]
          : r.status.tag === "Ended"
            ? [
                "Your mentorship with " + other + " ended",
                "You can still read your messages",
                "/centers/mentorship?with=" + r.id,
              ]
            : ["The request with " + other + " was declined", hall, page];
      add(
        false,
        "answer" + r.id + r.status.tag,
        ms(r.respondedAt),
        title,
        detail,
        href,
      );
    }
  }
  for (const r of live.resumeReviews) {
    const status = r.status.tag;
    if (r.mentorId === me.id && status === "Waiting")
      add(
        true,
        "resume" + r.id,
        ms(r.createdAt),
        nameOf(r.studentId) + " asked you to read their résumé",
        r.question,
        "/dashboard?tab=resumes&item=" + r.id,
      );
    if (r.studentId === me.id && r.answeredAt)
      add(
        false,
        "feedback" + r.id,
        ms(r.answeredAt),
        nameOf(r.mentorId) +
          (status === "Answered"
            ? " reviewed your résumé"
            : " can't review your résumé right now"),
        r.feedback.slice(0, 100) || "You can ask another mentor",
        "/centers/mentorship?tab=requests#resume-reviews",
      );
  }
  for (const b of live.bookings) {
    const other = nameOf(b.studentId === me.id ? b.mentorId : b.studentId);
    const when = showSoon(b.startsAt, now);
    const page = "/centers/conferences?item=" + b.id;
    const off = live.cancellations.find((c) => c.bookingId === b.id);
    if (off && off.byId !== me.id && now - ms(off.at) < 14 * DAY)
      add(
        false,
        "off" + b.id,
        ms(off.at),
        off.confirmed
          ? other + " cancelled your session"
          : other + " can't make the time you suggested",
        b.topic + " · " + when,
        page,
      );
    if (
      b.status.tag === "Proposed" &&
      ms(b.startsAt) > now &&
      (live.studentSent(b.id) ? b.mentorId : b.studentId) === me.id
    )
      add(
        true,
        "proposal" + b.id,
        ms(b.createdAt),
        other +
          (live.studentSent(b.id)
            ? " requested a meeting"
            : " proposed a time"),
        b.topic + " · " + when,
        page,
      );
    const reviewed = live.reviews.some(
      (r) => r.bookingId === b.id && r.reviewerId === me.id,
    );
    if (b.status.tag === "Completed" && !reviewed)
      add(
        true,
        "review" + b.id,
        ms(b.endsAt),
        "Review your session with " + other,
        b.topic,
        page,
      );
    const soon = ms(b.startsAt) - now < DAY && ms(b.endsAt) > now;
    if (b.status.tag === "Scheduled" && ms(b.endsAt) > now)
      add(
        soon,
        "confirmed" + b.id,
        ms(b.createdAt),
        "Meeting confirmed with " + other,
        b.topic + " · " + when,
        page,
      );
  }
  const titleOf = (id: bigint) =>
    live.competitions.find((c) => c.id === id)?.title ?? contests;
  // Scores are final once a competition closes.
  const isOpen = (id: bigint) =>
    live.competitions.some((c) => c.id === id && c.status.tag === "Open");
  for (const s of live.mySubmissions)
    if (s.score !== undefined)
      add(
        false,
        "score" + s.id,
        ms(s.createdAt),
        titleOf(s.competitionId) + " was scored",
        s.score + " out of 100",
        "/centers/competitions?item=" + s.competitionId,
      );
  for (const s of live.hostSubmissions)
    if (s.link && s.score === undefined && isOpen(s.competitionId))
      add(
        true,
        "entry" + s.id,
        ms(s.createdAt),
        nameOf(s.studentId) + " submitted a project",
        titleOf(s.competitionId),
        (mentor
          ? "/dashboard?tab=competitions&item="
          : "/centers/competitions?item=") + s.competitionId,
      );
  for (const a of live.companyApplications)
    if (a.status.tag === "Submitted")
      add(
        true,
        "application" + a.id,
        ms(a.createdAt),
        nameOf(a.studentId) + " applied",
        live.externships.find((e) => e.id === a.externshipId)?.title ?? "",
        "/centers/competitions?tab=externships",
      );
  for (const a of live.myApplications)
    if (a.status.tag !== "Submitted")
      add(
        false,
        "decision" + a.id,
        ms(a.createdAt),
        "Your application was " + a.status.tag.toLowerCase(),
        live.externships.find((e) => e.id === a.externshipId)?.title ?? "",
        "/centers/competitions?tab=externships",
      );
  return list.sort((a, b) => +b.todo - +a.todo || b.at - a.at);
}
