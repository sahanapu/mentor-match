import { useState } from "react";
import { CalendarDays } from "lucide-react";
import type { Booking } from "../module_bindings/types";
import { calendarFile, download } from "../lib/calendar";
import { useMember, useNow } from "../lib/live";
import { otherPerson } from "../lib/people";
import { Go, go, useQuery } from "../lib/query";
import { ms, showClock } from "../lib/time";
import { places } from "../places";
import { Heading } from "./Heading";
import { Schedule } from "./Schedule";
import { SessionCard, SessionWindow, type SessionView } from "./SessionCard";
import { SessionPage } from "./SessionPage";
import { Tabs, type Tab } from "./Tools";
import { Workshops } from "./Workshops";

const page = () => location.origin + "/centers/conferences";

export function ConferenceCenter() {
  const live = useMember();
  const query = useQuery();
  const [view, setView] = useState<SessionView>();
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

  const meets = live.role === "Student" || live.role === "Mentor";
  const proposals = live.bookings.filter((b) => b.status.tag === "Proposed");
  const upcoming = live.bookings
    .filter((b) => b.status.tag === "Scheduled")
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const past = live.bookings
    .filter((b) => b.status.tag === "Completed" || b.status.tag === "Cancelled")
    .sort((a, b) => ms(b.startsAt) - ms(a.startsAt));

  const workshops: Tab = { id: "workshops", label: "Workshops" };
  const tabs: Tab[] = meets
    ? [
        { id: "meetings", label: "Meetings" },
        { id: "schedule", label: "Schedule" },
        { id: "history", label: "History" },
        { id: "requests", label: "Requests", count: proposals.length },
        workshops,
      ]
    : [workshops];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? tabs[0].id;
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
      {meets && tab !== "workshops" && <CalendarBar sessions={upcoming} />}
      <div className="tools flex">
        <Tabs tabs={tabs} current={tab} />
      </div>
      {meets && tab !== "workshops" && <Week sessions={upcoming} />}
      {tab === "meetings" && (
        <div className="grid">
          {cards(upcoming)}
          <div className="empty pane glass">
            <h2>No meetings scheduled</h2>
            <button className="dark" onClick={() => go({ tab: "schedule" })}>
              Schedule a meeting
            </button>
          </div>
        </div>
      )}
      {tab === "schedule" && <Schedule />}
      {tab === "history" && (
        <div className="grid">
          {cards(past)}
          <div className="empty pane glass">No past sessions yet.</div>
        </div>
      )}
      {tab === "requests" && (
        <div className="grid">
          {cards(proposals)}
          <div className="empty pane glass">
            {live.role === "Mentor"
              ? "No times waiting for an answer."
              : "No meeting requests. When a mentor proposes a time, answer it here."}
          </div>
        </div>
      )}
      {tab === "workshops" && <Workshops />}
      <SessionWindow view={view} setView={setView} />
    </>
  );
}

function CalendarBar({ sessions }: { sessions: Booking[] }) {
  const live = useMember();
  return (
    <div className="calendar">
      <CalendarDays />
      <div>
        <b>Your calendar</b>
        <small>
          {sessions.length
            ? "One file with every session, for Google, Apple or Outlook"
            : "Sessions you book can be added to your calendar here"}
        </small>
      </div>
      <button
        className="dark"
        disabled={!sessions.length}
        onClick={() =>
          download(
            "atria-sessions.ics",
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
        Add to calendar
      </button>
    </div>
  );
}

function Week({ sessions }: { sessions: Booking[] }) {
  const live = useMember();
  const now = useNow();
  return (
    <div className="week" role="region" aria-label="Your week" tabIndex={0}>
      {Array.from({ length: 7 }, (_, i) => {
        const day = new Date(now);
        day.setDate(day.getDate() + i);
        const date = day.toDateString();
        return (
          <div key={i} className={i === 0 ? "today" : ""}>
            <small>
              {day.toLocaleDateString("en-US", { weekday: "short" })}
            </small>
            <h2>{day.getDate()}</h2>
            {sessions
              .filter((b) => b.startsAt.toDate().toDateString() === date)
              .map((b) => (
                <Go key={String(b.id)} to={{ item: b.id }}>
                  <small>
                    {showClock(b.startsAt)} ·{" "}
                    {live.nameOf(otherPerson(b, live.me.id))}
                  </small>
                </Go>
              ))}
          </div>
        );
      })}
    </div>
  );
}
