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
import { demoMentors, demoMeetings, type DemoMeeting } from "./demos";
import { Schedule } from "./Schedule";
import { SessionCard, SessionWindow, type SessionView } from "./SessionCard";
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

  const pending = demoMeetings(live.me.id);
  const proposals = live.bookings.filter((b) => b.status.tag === "Proposed");
  const upcoming = live.bookings
    .filter((b) => b.status.tag === "Scheduled")
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const tabs: Tab[] = [
    { id: "meetings", label: "Meetings" },
    {
      id: "requests",
      label: "Requests",
      count: proposals.length + pending.length,
    },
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
          pending={pending}
          join={(id) => setView({ kind: "call", id })}
        />
      )}
      {tab === "schedule" && <Schedule />}
      {tab === "requests" && (
        <div className="grid request-list">
          {cards(proposals)}
          {pending.map((meeting) => (
            <article
              className="meeting-request"
              key={meeting.mentor + meeting.startsAt}
            >
              <time>
                {new Date(meeting.startsAt).toLocaleDateString(undefined, {
                  month: "short",
                })}
                <b>{new Date(meeting.startsAt).getDate()}</b>
              </time>
              <div>
                <small>Demo meeting · Pending approval</small>
                <h2>{meeting.topic}</h2>
                <p>
                  {meeting.mentor} ·{" "}
                  {new Date(meeting.startsAt).toLocaleString()}
                </p>
                <p>30 min · Remote · Waiting for mentor approval</p>
              </div>
              <Go to={{ tab: "meetings", day: String(meeting.startsAt) }}>
                View in calendar
              </Go>
            </article>
          ))}
          {!pending.length && !proposals.length && (
            <div className="empty pane glass">
              {live.role === "Mentor"
                ? "No times waiting for an answer."
                : "No meeting requests. When a mentor proposes a time, answer it here."}
            </div>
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
const examples = [
  [
    0,
    10,
    1,
    "Portfolio review",
    "Pick two projects for your portfolio. We’ll walk through the checkout flow with a keyboard and rewrite the case study around the decisions you made.",
  ],
  [
    1,
    14,
    3,
    "Data stories",
    "Bring your survey results and a first chart. We’ll compare two ways to show the outliers and write a caption that explains why they matter.",
  ],
  [
    2,
    11,
    11,
    "User interviews",
    "Practice the first five minutes of a research interview. We’ll flag leading questions and agree on who to invite for the pilot.",
  ],
  [
    3,
    15,
    5,
    "Robot demo",
    "Review the gripper prototype and the video of its last test. We’ll identify where the motor stalls and plan a lighter assembly.",
  ],
  [
    4,
    9.5,
    2,
    "Brand critique",
    "Compare your two library logo concepts at small sizes. We’ll choose a typeface, adjust the spacing and prepare a one-page style guide.",
  ],
] as const;
function Week({
  sessions,
  pending,
  join,
}: {
  sessions: Booking[];
  pending: DemoMeeting[];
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
  const actual = [
    ...sessions.map((b) => ({
      key: "b" + b.id,
      sample: undefined,
      agenda: undefined,
      start: b.startsAt.toDate(),
      end: b.endsAt.toDate(),
      name: live.nameOf(otherPerson(b, live.me.id)),
      topic: b.topic,
      booking: b,
    })),
    ...pending.map((m) => ({
      key: m.mentor + m.startsAt,
      sample: undefined,
      agenda: undefined,
      start: new Date(m.startsAt),
      end: new Date(m.startsAt + 1800000),
      name: m.mentor,
      topic: m.topic,
      booking: undefined,
    })),
  ].sort((a, b) => +a.start - +b.start);
  const monday = new Date(now);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  monday.setHours(0, 0, 0, 0);
  const samples = [0, 7]
    .flatMap((offset) =>
      examples.map(([day, hour, id, topic, agenda]) => {
        const date = shift(monday, day + offset);
        date.setMinutes(hour * 60);
        const sample = "demo-" + id;
        return {
          key: sample + offset,
          sample,
          agenda,
          start: date,
          end: new Date(+date + 3600000),
          name: demoMentors[sample].name,
          topic,
          booking: undefined,
        };
      }),
    )
    .filter(
      (e) =>
        !actual.some(
          (a) => +a.start < +e.end + 1800000 && +a.end > +e.start - 1800000,
        ),
    );
  const events = [...actual, ...samples].sort((a, b) => +a.start - +b.start);
  const week = events.filter((e) => e.start >= start && e.start < end);
  const upcoming = events.filter((e) => +e.end > now);
  const selected =
    week.find((e) => e.key === choice) ??
    week.find((e) => +e.start === Number(query.get("day"))) ??
    week.find((e) => e.booking && +e.end > now) ??
    week.find((e) => +e.end > now) ??
    week[0];
  const booking = selected?.booking;
  const days = Array.from({ length: shift(end, -1).getDate() }, (_, i) =>
    shift(start, i),
  ).filter((day) => day.getDay() > 0 && day.getDay() < 6);
  const weekends = week.filter((event) =>
    [0, 6].includes(event.start.getDay()),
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
          {["Mon", "Tue", "Wed", "Thu", "Fri"].map((label) => (
            <strong key={label}>{label}</strong>
          ))}
          {days.map((day, i) => (
            <div
              key={+day}
              style={i === 0 ? { gridColumnStart: day.getDay() } : undefined}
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
        {weekends.map((event) => (
          <button
            className="week-next"
            key={event.key}
            onClick={() => pick(event.key)}
          >
            Weekend · {shortDate(event.start)} · {clock(event.start)} ·{" "}
            {event.topic}
          </button>
        ))}
      </section>
      <aside>
        <section className="meeting-info">
          <h3>Meeting details</h3>
          {selected ? (
            <>
              <h2>{selected.topic}</h2>
              <div className="host-line">
                {selected.sample && (
                  <img src={demoMentors[selected.sample].photo} alt="" />
                )}
                <b>{selected.name}</b>
                {selected.sample && <small>Demo</small>}
              </div>
              <p>
                <Clock />
                {shortDate(selected.start)} · {clock(selected.start)} –{" "}
                {clock(selected.end)}
              </p>
              <p>
                <Video />
                {booking
                  ? booking.mode.tag === "Video"
                    ? "Online · Atria Room"
                    : "Text chat"
                  : selected.sample
                    ? "Online · Sample meeting"
                    : "Demo request · Pending approval"}
              </p>
              {selected.sample && (
                <>
                  <b>Agenda</b>
                  <p>{selected.agenda}</p>
                  <Go
                    className="message-host"
                    to={{ tab: "messages", sample: selected.sample }}
                  >
                    Message {selected.name.split(" ")[0]} →
                  </Go>
                </>
              )}
              {booking && (
                <>
                  <b>Brief agenda</b>
                  <p>{selected.topic}</p>
                  <div className="meeting-actions">
                    <button className="dark" onClick={() => join(booking.id)}>
                      Join Session →
                    </button>
                    <button
                      onClick={() =>
                        download(
                          "atria-session.ics",
                          "text/calendar",
                          calendarFile(
                            [{ session: booking, name: selected.name }],
                            page() + "?item=" + booking.id,
                          ),
                        )
                      }
                    >
                      <Plus />
                      Add to Calendar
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
                  {e.booking ? "Scheduled" : e.sample ? "Demo" : "Pending"}
                </small>
              </button>
            ))}
          {!upcoming.some((e) => e !== selected) && (
            <p>Your upcoming sessions will appear here.</p>
          )}
          {sessions.length > 0 && (
            <button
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
              Export all sessions
            </button>
          )}
        </section>
      </aside>
    </div>
  );
}
