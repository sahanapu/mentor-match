import { ConferenceMessages } from "./ConferenceMessages";
import { Discussions } from "./Discussions";
import "./conference.css";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Clock, Video, Plus } from "lucide-react";
import type { Booking } from "../module_bindings/types";
import { calendarFile, download } from "../lib/calendar";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms } from "../lib/time";
import { places } from "../places";
import { Heading } from "./Heading";
import { Schedule } from "./Schedule";
import {
  JoinButton,
  SessionCard,
  SessionWindow,
  type SessionView,
} from "./SessionCard";
import { SessionPage } from "./SessionPage";
import { Tabs, type Tab } from "./Tools";

const page = () => location.origin + "/centers/conferences";

export function ConferenceCenter() {
  const live = useMember();
  const query = useQuery();
  const [view, setView] = useState<SessionView>();
  if (query.get("tab") === "messages")
    return (
      <>
        <Heading title="Messages" />
        <ConferenceMessages />
      </>
    );
  if (query.get("tab") === "forum")
    return (
      <div className="group-forum">
        <Heading title="Group forum" />
        <Discussions tabs={null} />
      </div>
    );
  const id = query.id("item");
  // Booking a time leads here with the slot, because its session doesn't have an id until then.
  const slot = query.id("booked");
  const picked = live.bookings
    .filter((b) => (slot === undefined ? b.id === id : b.slotId === slot))
    .sort((a, b) => Number(b.id - a.id))[0];
  if (picked)
    return (
      <SessionPage
        key={String(picked.id)}
        booking={picked}
        fresh={slot !== undefined}
      />
    );

  const proposals = live.bookings.filter((b) => b.status.tag === "Proposed");
  const reviewed = new Set(
    live.reviews
      .filter((r) => r.reviewerId === live.me.id)
      .map((r) => r.bookingId),
  );
  const awaitingReview = live.bookings
    .filter((b) => b.status.tag === "Completed" && !reviewed.has(b.id))
    .sort((a, b) => ms(b.endsAt) - ms(a.endsAt));
  const upcoming = live.bookings
    .filter((b) => b.status.tag === "Scheduled")
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const tabs: Tab[] = [
    { id: "meetings", label: "Meetings" },
    { id: "requests", label: "Requests", count: proposals.length },
  ];
  const tab = query.get("tab") || "meetings";
  const cards = (rows: Booking[]) =>
    rows.map((b) => (
      <SessionCard
        key={String(b.id)}
        booking={b}
        join={() => setView({ kind: "call", id: b.id })}
        review={() => setView({ kind: "review", id: b.id })}
      />
    ));
  return (
    <>
      <Heading title={places[2]} />
      {id !== undefined && (
        <p className="notice">That session isn't one of yours.</p>
      )}

      <div className="tools flex">
        <Tabs tabs={tabs} current={tab} />
      </div>
      {tab !== "requests" && tab !== "schedule" && (
        <Week
          sessions={upcoming}
          proposals={proposals}
          join={(id) => setView({ kind: "call", id })}
        />
      )}
      {tab === "meetings" && awaitingReview.length > 0 && (
        <section aria-label="Sessions awaiting feedback">
          <h2>Leave a review</h2>
          <div className="grid">{cards(awaitingReview)}</div>
        </section>
      )}
      {tab === "schedule" && <Schedule />}
      {tab === "requests" && (
        <div className="grid request-list">
          {cards(proposals)}
          {!proposals.length && (
            <p className="blank">
              {live.role === "Mentor"
                ? "No times waiting for an answer."
                : "No meeting requests. Times you ask for, and times a mentor proposes, show up here."}
            </p>
          )}
        </div>
      )}

      <SessionWindow view={view} setView={setView} />
    </>
  );
}

function shift(date: Date, days: number) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
const shortDate = (date: Date) =>
  date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
const clock = (date: Date) =>
  date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
function Week({
  sessions,
  proposals,
  join,
}: {
  sessions: Booking[];
  proposals: Booking[];
  join: (id: bigint) => void;
}) {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const [anchor, setAnchor] = useState(
    () => new Date(Number(query.get("day")) || now),
  );
  const [choice, pick] = useState("");
  const start = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
  const end = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1);
  start.setHours(0, 0, 0, 0);
  const events = [...sessions, ...proposals]
    .map((b) => ({
      key: "b" + b.id,
      start: b.startsAt.toDate(),
      end: b.endsAt.toDate(),
      name: live.nameOf(otherPerson(b, live.me.id)),
      topic: b.topic,
      booking: b,
      scheduled: b.status.tag === "Scheduled",
    }))
    .sort((a, b) => +a.start - +b.start);
  const week = events.filter((e) => e.start >= start && e.start < end);
  const upcoming = events.filter((e) => +e.end > now);
  const selected =
    week.find((e) => e.key === choice) ??
    week.find((e) => +e.start === Number(query.get("day"))) ??
    week.find((e) => e.scheduled && +e.end > now) ??
    week.find((e) => +e.end > now) ??
    week[0];
  const booking = selected?.booking;
  const photo =
    booking && live.profileOf(otherPerson(booking, live.me.id))?.photoUrl;
  const days = Array.from({ length: shift(end, -1).getDate() }, (_, i) =>
    shift(start, i),
  );
  function move(offset: number) {
    setAnchor(new Date(start.getFullYear(), start.getMonth() + offset, 1));
    pick("");
  }
  return (
    <div className="weekly">
      <section className="week-panel">
        <div className="week-nav">
          <h2>
            {start.toLocaleDateString(undefined, {
              month: "long",
              year: "numeric",
            })}
          </h2>
          <button
            onClick={() => {
              setAnchor(new Date(now));
              pick("");
            }}
          >
            Today
          </button>
          <button aria-label="Previous month" onClick={() => move(-1)}>
            <ChevronLeft />
          </button>
          <button aria-label="Next month" onClick={() => move(1)}>
            <ChevronRight />
          </button>
        </div>
        <div className="work-month">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((label) => (
            <strong key={label}>{label}</strong>
          ))}
          {days.map((day, i) => (
            <div
              key={+day}
              style={
                i === 0 ? { gridColumnStart: day.getDay() + 1 } : undefined
              }
            >
              <time
                aria-current={
                  day.toDateString() === new Date(now).toDateString()
                    ? "date"
                    : undefined
                }
              >
                {day.getDate()}
              </time>
              {week
                .filter(
                  (event) => event.start.toDateString() === day.toDateString(),
                )
                .map((event) => (
                  <button
                    key={event.key}
                    data-tone={event.scheduled ? "booked" : "pending"}
                    title={event.name + " · " + event.topic}
                    aria-pressed={event === selected}
                    onClick={() => pick(event.key)}
                  >
                    <small>{clock(event.start)}</small>
                    <b>{event.topic}</b>
                  </button>
                ))}
            </div>
          ))}
        </div>
      </section>
      <aside>
        <section className="meeting-info">
          {selected ? (
            <>
              <h2>{selected.topic}</h2>
              <div className="host-line">
                {photo && <img src={photo} alt="" />}
                <b>{selected.name}</b>
              </div>
              <p>
                <Clock />
                {shortDate(selected.start)} · {clock(selected.start)} to{" "}
                {clock(selected.end)}
              </p>
              <p>
                <Video />
                {booking?.mode.tag === "Video" ? "Video call" : "Text chat"}
                {!selected.scheduled && " · Pending approval"}
              </p>
              {booking && !selected.scheduled && (
                <Go to={{ item: booking.id }}>View request</Go>
              )}
              {booking && selected.scheduled && (
                <>
                  <div className="meeting-actions">
                    <JoinButton
                      booking={booking}
                      join={() => join(booking.id)}
                    />
                    <button
                      onClick={() =>
                        download(
                          "mentorshipmatch-session.ics",
                          "text/calendar",
                          calendarFile(
                            [{ session: booking, name: selected.name }],
                            page() + "?item=" + booking.id,
                          ),
                        )
                      }
                    >
                      <Plus />
                      Add to calendar
                    </button>
                    <Go to={{ item: booking.id }}>Manage session</Go>
                  </div>
                </>
              )}
            </>
          ) : (
            <>
              <h2>No meetings this month</h2>
              <Go className="dark" to={{ tab: "schedule" }}>
                Schedule a meeting
              </Go>
            </>
          )}
        </section>
        <section>
          <h3>Up next</h3>
          {upcoming
            .filter((e) => e !== selected)
            .slice(0, 5)
            .map((e) => (
              <button
                className="week-next"
                key={e.key}
                onClick={() => {
                  setAnchor(e.start);
                  pick(e.key);
                }}
              >
                <b>
                  {e.topic} · {e.name}
                </b>
                <small>
                  {shortDate(e.start)} · {clock(e.start)} ·{" "}
                  {e.scheduled ? "Scheduled" : "Pending"}
                </small>
              </button>
            ))}
          {!upcoming.some((e) => e !== selected) && (
            <p>{selected ? "Nothing else scheduled." : "Nothing scheduled."}</p>
          )}
          {sessions.length > 0 && (
            <button
              onClick={() =>
                download(
                  "mentorshipmatch-sessions.ics",
                  "text/calendar",
                  calendarFile(
                    sessions.map((session) => ({
                      session,
                      name: live.nameOf(otherPerson(session, live.me.id)),
                    })),
                    page(),
                  ),
                )
              }
            >
              Export all sessions
            </button>
          )}
        </section>
      </aside>
    </div>
  );
}
