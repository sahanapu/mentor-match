/** Everything about one session. Also the confirmation after booking or proposing a time. */
import { useEffect, useState } from "react";
import { CalendarDays, Check } from "lucide-react";
import type { Booking } from "../module_bindings/types";
import { calendarFile, download, googleLink } from "../lib/calendar";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { Go } from "../lib/query";
import { MINUTE, ms, showClock, showSoon, showTime } from "../lib/time";
import { Avatar } from "../ui/Avatar";
import { PersonLink } from "../ui/PersonLink";
import { Notes } from "./Notes";
import { ReviewText } from "./Reviews";
import {
  AnswerProposal,
  CancelSession,
  JoinButton,
  modeLabel,
  sessionPage,
  SessionWindow,
  type SessionView,
} from "./SessionCard";

export function SessionPage({
  booking: b,
  fresh,
  mentorDashboard = false,
}: {
  booking: Booking;
  /** True right after booking it. */
  fresh: boolean;
  mentorDashboard?: boolean;
}) {
  const live = useMember();
  const now = useNow();
  const [view, setView] = useState<SessionView>();
  const other = otherPerson(b, live.me.id);
  const name = live.nameOf(other);
  const status = b.status.tag;
  const standalone = b.requestId >= 1n << 63n;
  const active = live.requests.some(
    (r) => r.id === b.requestId && r.status.tag === "Accepted",
  );
  const off = live.cancellations.find((c) => c.bookingId === b.id);
  const minutes = Math.round((ms(b.endsAt) - ms(b.startsAt)) / MINUTE);
  const state = {
    Scheduled:
      ms(b.endsAt) < now
        ? "This time has passed. Open the session to finish up."
        : "Booked · " + showSoon(b.startsAt, now),
    Proposed:
      (live.studentSent(b.id) ? b.studentId : b.mentorId) === live.me.id
        ? `Waiting for ${name} to accept this time`
        : `${name} proposed this time`,
    Completed: "Finished",
    Cancelled: !off
      ? "Cancelled"
      : off.byId === live.me.id
        ? "You cancelled this"
        : off.confirmed
          ? `${name} cancelled this`
          : `${name} can't make this time`,
  }[status];
  useEffect(() => {
    document.title = b.topic + " · MentorshipMatch";
  }, [b.topic]);
  return (
    <>
      <Go className="crumb" to={mentorDashboard ? { tab: "meetings" } : {}}>
        All meetings
      </Go>
      {fresh && (status === "Scheduled" || status === "Proposed") && (
        <p className="notice booked" role="status">
          <Check />
          {status === "Scheduled"
            ? `You're booked with ${name}. Add it to your calendar so you don't miss it.`
            : `We sent this time to ${name}. It's booked once they accept.`}
        </p>
      )}
      <div className="split session">
        <div className="pane">
          <small>{state}</small>
          <h1>{b.topic}</h1>
          <div className="flex">
            <Avatar name={name} photo={live.profileOf(other)?.photoUrl} />
            <div>
              <PersonLink id={other} />
              <small>{live.profileOf(other)?.headline}</small>
            </div>
          </div>
          <p>
            {showTime(b.startsAt)} to {showClock(b.endsAt)}
            {"\n"}
            {minutes} minutes · {modeLabel(b)} · your time zone
          </p>
          {status === "Scheduled" && (
            <>
              <JoinButton
                booking={b}
                join={() => setView({ kind: "call", id: b.id })}
              />
              <div className="flex">
                <a
                  className="textLink"
                  target="_blank"
                  rel="noreferrer"
                  href={googleLink(
                    b,
                    name,
                    location.origin + sessionPage(b.id),
                  )}
                >
                  Add to Google Calendar
                </a>
                <button
                  onClick={() =>
                    download(
                      "mentorshipmatch-session.ics",
                      "text/calendar",
                      calendarFile(
                        [{ session: b, name }],
                        location.origin + sessionPage(b.id),
                      ),
                    )
                  }
                >
                  <CalendarDays /> Calendar file
                </button>
              </div>
              <CancelSession booking={b} />
            </>
          )}
          {status === "Proposed" && <AnswerProposal booking={b} />}
          {(status === "Completed" || status === "Cancelled") && active && (
            <Go
              className="dark"
              to={{
                tab: "schedule",
                with: b.requestId,
                topic: status === "Cancelled" ? b.topic : undefined,
              }}
            >
              {status === "Cancelled"
                ? "Pick another time"
                : "Book the next one"}
            </Go>
          )}
          <a
            className="textLink"
            href={
              standalone
                ? "/centers/conferences?tab=messages&with=" + b.requestId
                : mentorDashboard
                  ? "/dashboard?tab=messages&with=" + b.requestId
                  : "/centers/mentorship?with=" + b.requestId
            }
          >
            Open messages
          </a>
        </div>
        <div className="stack">
          {(active || standalone) && status !== "Cancelled" ? (
            <div className="pane">
              <Notes booking={b} />
            </div>
          ) : (
            b.notes && (
              <div className="pane">
                <h2>Notes</h2>
                <p>{b.notes}</p>
              </div>
            )
          )}
          {status === "Completed" && (
            <SessionReviews
              booking={b}
              write={() => setView({ kind: "review", id: b.id })}
            />
          )}
        </div>
      </div>
      <SessionWindow view={view} setView={setView} />
    </>
  );
}

function SessionReviews({
  booking,
  write,
}: {
  booking: Booking;
  write: () => void;
}) {
  const live = useMember();
  const reviews = live.reviews.filter((r) => r.bookingId === booking.id);
  const written = reviews.some((r) => r.reviewerId === live.me.id);
  return (
    <div className="pane">
      <h2>Reviews</h2>
      {reviews.map((review) => (
        <ReviewText key={String(review.id)} review={review} />
      ))}
      {!written && (
        <button className="dark" onClick={write}>
          Review session
        </button>
      )}
    </div>
  );
}
