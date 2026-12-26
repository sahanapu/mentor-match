/** Puts sessions in Google, Apple or Outlook calendars. */
import type { Booking } from "../module_bindings/types";

type Session = Pick<Booking, "id" | "startsAt" | "endsAt" | "topic">;

/** "20270105T160000Z", the format both Google and .ics files use. */
const stamp = (date: Date) =>
  date.toISOString().replace(/[-:]/g, "").split(".")[0] + "Z";

export function googleLink(session: Session, name: string, page: string) {
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: session.topic + " with " + name,
      dates:
        stamp(session.startsAt.toDate()) + "/" + stamp(session.endsAt.toDate()),
      details: page,
    })
  );
}

/** Commas, semicolons, backslashes and new lines have a meaning in .ics files. */
const escape = (text: string) =>
  text.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** A calendar file with every session in it. */
export function calendarFile(
  sessions: { session: Session; name: string }[],
  page: string,
  now = new Date(),
) {
  const events = sessions.flatMap(({ session, name }) => [
    "BEGIN:VEVENT",
    "UID:session-" + session.id + "@mentorshipmatch",
    "DTSTAMP:" + stamp(now),
    "DTSTART:" + stamp(session.startsAt.toDate()),
    "DTEND:" + stamp(session.endsAt.toDate()),
    "SUMMARY:" + escape(session.topic + " with " + name),
    "DESCRIPTION:" + escape(page),
    "END:VEVENT",
  ]);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//MentorshipMatch//Sessions//EN",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}

export function download(name: string, type: string, text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  link.click();
  // Safari needs the address to live a moment after the click.
  setTimeout(() => URL.revokeObjectURL(link.href), 1_000);
}
