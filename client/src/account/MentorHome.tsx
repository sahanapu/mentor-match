import { useEffect, useState, useSyncExternalStore } from "react";
import { MentorCompetitions } from "./MentorCompetitions";
import { useReducer } from "spacetimedb/react";
import {
  Trophy,
  CalendarDays,
  CalendarClock,
  Plus,
  Mail,
  Menu,
  BarChart3,
  MessagesSquare,
  Users,
} from "lucide-react";
import { reducers } from "../module_bindings";
import { useMember } from "../lib/live";
import { Go, go, useQuery } from "../lib/query";
import { resetIdentity } from "../lib/conn";
import { useAction } from "../lib/action";
import { ms, showTime } from "../lib/time";
import { Frame } from "../ui/Frame";
import { Avatar } from "../ui/Avatar";
import {
  SessionCard,
  SessionWindow,
  type SessionView,
} from "../centers/SessionCard";
import { SessionPage } from "../centers/SessionPage";
import { Schedule } from "../centers/Schedule";
import { ConferenceMessages } from "../centers/ConferenceMessages";
import { Problem } from "../ui/Problem";
import { Discussions } from "../centers/Discussions";
import { AnswerRequest } from "../centers/AnswerRequest";
import { MentorshipPage, Mentorships } from "../centers/MentorshipPage";
import { nextFromUrl } from "../campus/pages";
import { AccountSettings } from "./AccountSettings";
import { ProfileForm } from "./ProfileForm";
import "../centers/conference.css";
import "./home.css";
import { Availability } from "./WeeklySchedule";
import { ActivityChart } from "./ActivityChart";
import { RatingStars } from "../centers/Reviews";
import { Rail } from "../campus/Rail";
import "../rail.css";

const mobileRail = () =>
  matchMedia("(max-width: 940px), (max-aspect-ratio: 13/11)");
function subscribeRail(update: () => void) {
  const media = mobileRail();
  media.addEventListener("change", update);
  return () => media.removeEventListener("change", update);
}

const pages = [
  ["overview", "Overview", BarChart3],
  ["availability", "Availability", CalendarDays],
  ["meetings", "Meetings", CalendarClock],
  ["competitions", "Competitions", Trophy],
  ["messages", "Messages", MessagesSquare],
  ["forum", "Group forum", Users],
] as const;

/** Pages with no button of their own in the sidebar. Other pages link to them. */
const hidden = {
  schedule: "Propose a time",
  profile: "My profile",
  settings: "Account settings",
  active: "My students",
};
export default function MentorHome() {
  const { profile, requests } = useMember(),
    query = useQuery();
  // Logging in can start from a link to another page. Go there now.
  useEffect(() => {
    const next = nextFromUrl();
    if (next) location.replace(next);
  }, []);
  const [collapsed, collapse] = useState(true);
  const mobile = useSyncExternalStore(
    subscribeRail,
    () => mobileRail().matches,
  );
  const [menu, toggle] = useState(false);
  const [simulation, simulate] = useState(true);
  const conferenceLink = location.pathname === "/centers/conferences";
  const competitionLink = location.pathname === "/centers/competitions";
  const destination =
    query.get("tab") ||
    query.get("panel") ||
    (conferenceLink ? "meetings" : competitionLink ? "competitions" : "");
  const mentorship =
    location.pathname === "/centers/mentorship"
      ? requests.find((r) => r.id === query.id("with"))
      : undefined;
  const [tab, title] =
    query.get("section") === "availability"
      ? pages[1]
      : Object.hasOwn(hidden, destination)
        ? [destination, hidden[destination as keyof typeof hidden]]
        : (pages.find(([id]) => id === destination) ?? pages[0]);
  const logout = useReducer(reducers.logout);
  const { run, busy, error } = useAction();
  return (
    <Frame
      className={
        "mentor-home" +
        (collapsed ? " compact-rail" : "") +
        (menu ? " menu-open" : "")
      }
    >
      <button
        className="mh-mobile"
        onClick={() => toggle(true)}
        aria-label="Open navigation"
      >
        <Menu size={22} />
      </button>
      {mobile && menu && (
        <button
          className="mh-shade"
          aria-label="Close menu"
          onClick={() => toggle(false)}
        />
      )}
      <Rail
        page={
          tab === "profile"
            ? pages.length
            : pages.findIndex(([id]) => id === tab)
        }
        go={(index) => {
          toggle(false);
          if (index === pages.length + 1) {
            void run(() => logout(), resetIdentity);
          } else {
            go({ tab: pages[index]?.[0] ?? "profile" });
          }
        }}
        mobile={mobile}
        menu={menu}
        closeMenu={() => toggle(false)}
        pinned={!collapsed}
        setPinned={(pinned) => collapse(!pinned)}
        person={profile}
        counts={{}}
        navigation={{
          items: pages.map(([, label, icon]) => ({ label, icon })),
          profile: pages.length,
          logout: pages.length + 1,
          busy,
        }}
      />
      <Problem text={error} />
      {!mentorship && (
        <div className="mh-title">
          <h1>
            {tab === "overview" ? "Welcome, " + profile.displayName : title}
          </h1>
        </div>
      )}
      {mentorship ? (
        <MentorshipPage key={String(mentorship.id)} request={mentorship} />
      ) : tab === "active" ? (
        <Mentorships />
      ) : tab === "settings" ? (
        <div className="mh-edit panel">
          <AccountSettings />
        </div>
      ) : tab === "availability" ? (
        <Availability />
      ) : tab === "meetings" ? (
        <MentorMeetings />
      ) : tab === "schedule" ? (
        <Schedule mentorDashboard />
      ) : tab === "competitions" ? (
        <MentorCompetitions />
      ) : tab === "profile" ? (
        <div className="mh-edit panel">
          <ProfileForm />
          <Go className="mh-link" to={{ tab: "settings" }}>
            Account settings →
          </Go>
        </div>
      ) : tab === "forum" ? (
        <div className="group-forum">
          <Discussions tabs={null} />
        </div>
      ) : tab === "messages" ? (
        <ConferenceMessages />
      ) : (
        <Overview simulation={simulation} simulate={simulate} />
      )}
    </Frame>
  );
}

function MentorMeetings() {
  const { bookings, requests } = useMember();
  const query = useQuery();
  const [view, setView] = useState<SessionView>();
  const slot = query.id("booked");
  const selected =
    slot === undefined
      ? bookings.find((b) => b.id === query.id("item"))
      : bookings
          .filter((b) => b.slotId === slot)
          .sort((a, b) => Number(b.id - a.id))[0];
  if (selected)
    return (
      <SessionPage
        key={String(selected.id)}
        booking={selected}
        fresh={slot !== undefined}
        mentorDashboard
      />
    );

  const active = bookings
    .filter((b) => b.status.tag === "Proposed" || b.status.tag === "Scheduled")
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt));
  const past = bookings
    .filter((b) => b.status.tag === "Completed" || b.status.tag === "Cancelled")
    .sort((a, b) => ms(b.startsAt) - ms(a.startsAt));
  return (
    <div className="mh-meetings">
      {requests.some((request) => request.status.tag === "Accepted") && (
        <div className="mh-toolbar">
          <a className="mh-primary" href="/centers/conferences?tab=schedule">
            Propose a time
          </a>
        </div>
      )}
      {[
        { rows: active, label: "Upcoming" },
        { rows: past, label: "Past sessions" },
      ].map(({ rows, label }) => (
        <section className="mh-card" key={label}>
          <h2>{label}</h2>
          <div className="mh-session-grid">
            {rows.map((booking) => (
              <SessionCard
                key={String(booking.id)}
                booking={booking}
                mentorDashboard
                join={() => setView({ kind: "call", id: booking.id })}
                review={() => setView({ kind: "review", id: booking.id })}
              />
            ))}
          </div>
          {!rows.length && <p>No sessions here yet.</p>}
        </section>
      ))}
      <SessionWindow view={view} setView={setView} />
    </div>
  );
}

function Overview({
  simulation,
  simulate,
}: {
  simulation: boolean;
  simulate: (active: boolean) => void;
}) {
  const live = useMember(),
    id = live.me.id;
  const requests = live.requests.filter((r) => r.mentorId === id);
  const meetingRequests = live.bookings.filter(
    (b) => b.status.tag === "Proposed" && live.studentSent(b.id),
  );
  const pending = requests.filter(
    (r) =>
      r.status.tag === "Pending" &&
      !meetingRequests.some((b) => b.requestId === r.id),
  );
  const sessions = live.bookings.filter((b) => b.mentorId === id);
  const reviews = live.reviews.filter((r) => r.revieweeId === id);
  const upcoming = sessions
    .filter(
      (b) =>
        b.status.tag === "Scheduled" &&
        b.endsAt.toDate().getTime() > Date.now(),
    )
    .sort((a, b) => +a.startsAt.toDate() - +b.startsAt.toDate());
  const stats = [
    [
      "Active mentees",
      requests.filter((r) => r.status.tag === "Accepted").length,
    ],
    [
      "Sessions completed",
      sessions.filter((b) => b.status.tag === "Completed").length,
    ],
    ["Messages sent", live.messages.filter((m) => m.senderId === id).length],
    [
      "Average rating",
      reviews.length
        ? (
            reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
          ).toFixed(1) + " / 5"
        : "—",
    ],
  ];
  const [period, setPeriod] = useState(8);
  const [metric, selectMetric] = useState("Requests");
  const hosted = live.competitions.filter((c) => c.hostId === id);
  const entries = live.hostSubmissions.filter(
    (s) => s.link && hosted.some((c) => c.id === s.competitionId),
  );
  const scored = simulation
    ? 38
    : entries.filter((s) => s.score !== undefined).length;
  const percent = simulation
    ? 76
    : entries.length
      ? (100 * scored) / entries.length
      : 0;
  const openIds = new Set(
    hosted.filter((c) => c.status.tag === "Open").map((c) => c.id),
  );
  const waiting = simulation
    ? 12
    : entries.filter(
        (s) => s.score === undefined && openIds.has(s.competitionId),
      ).length;
  const activity = [
    {
      name: "Requests",
      dates: requests
        .filter((r) => !r.invited)
        .map((r) => r.createdAt.toDate()),
      sample: [3, 6, 4, 5, 7, 6, 10, 8, 9, 11, 8, 12],
    },
    {
      name: "Sessions",
      dates: sessions
        .filter((s) => s.status.tag === "Completed")
        .map((s) => s.startsAt.toDate()),
      sample: [2, 3, 2, 4, 3, 5, 4, 6, 4, 8, 7, 9],
    },
    {
      name: "Messages",
      dates: live.messages
        .filter((m) => m.senderId === id)
        .map((m) => m.sentAt.toDate()),
      sample: [8, 10, 14, 12, 18, 27, 22, 34, 25, 38, 32, 42],
    },
    {
      name: "Forum",
      dates: [...live.posts, ...live.replies]
        .filter((p) => p.authorId === id)
        .map((p) => p.createdAt.toDate()),
      sample: [1, 3, 0, 4, 2, 1, 5, 3, 6, 4, 7, 4],
    },
  ];
  const series = activity.find((a) => a.name === metric) ?? activity[0];
  const compare = metric === "Sessions" ? activity[0] : activity[1];
  const weeks = Array.from({ length: period }, (_, i) => {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    start.setDate(
      start.getDate() - ((start.getDay() + 6) % 7) - (period - 1 - i) * 7,
    );
    const end = new Date(start);
    end.setDate(end.getDate() + 7);
    const count = simulation
      ? series.sample[12 - period + i]
      : series.dates.filter((date) => date >= start && date < end).length;
    return {
      label: start.toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      count,
      values: activity.map((a) =>
        simulation
          ? a.sample[12 - period + i]
          : a.dates.filter((d) => d >= start && d < end).length,
      ),
      comparison: simulation
        ? compare.sample[12 - period + i]
        : compare.dates.filter((d) => d >= start && d < end).length,
    };
  });
  const total = weeks.reduce((n, w) => n + w.count, 0);
  const peak = weeks.reduce((a, b) => (a.count > b.count ? a : b));
  const ratings = [5, 4, 3, 2, 1].map((rating, i) =>
    simulation
      ? [16, 4, 0, 0, 0][i]
      : reviews.filter((r) => r.rating === rating).length,
  );
  const statuses = ["Completed", "Scheduled", "Proposed", "Cancelled"].map(
    (name, i) => ({
      name,
      count: simulation
        ? [57, 8, 4, 3][i]
        : sessions.filter((b) => b.status.tag === name).length,
    }),
  );

  return (
    <>
      <div className="mh-actions">
        <Go className="mh-primary" to={{ tab: "competitions", new: "1" }}>
          <Plus size={17} />
          Host a competition
        </Go>
        <Go to={{ tab: "availability" }}>
          <CalendarDays size={16} />
          Manage availability
        </Go>
        <Go to={{ tab: "messages" }}>
          <Mail size={16} />
          Open inbox
        </Go>
        <button
          className="simulation-button"
          aria-pressed={simulation}
          onClick={() => simulate(!simulation)}
        >
          {simulation ? "Exit simulation" : "Run simulation"}
        </button>
      </div>
      {simulation && (
        <div className="simulation-banner" role="status">
          Simulation · Sample analytics for a 12-week mentoring program
        </div>
      )}
      <div className="mh-stats">
        {stats.map(([label, value], i) => {
          const bars =
            i === 3 ? ratings.slice().reverse() : weeks.map((w) => w.values[i]);
          const average = simulation
            ? 4.8
            : reviews.length
              ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
              : 0;
          return (
            <div className="mh-card" key={label}>
              <span>{label}</span>
              <b>{simulation ? [14, 57, 282, "4.8 / 5"][i] : value}</b>
              {i === 3 ? (
                <RatingStars rating={average} />
              ) : (
                <small>
                  {["New requests", "Completed sessions", "Sent messages"][i]} ·{" "}
                  {period} weeks
                </small>
              )}
              <div className="mini-bars" aria-hidden="true">
                {bars.map((v, n) => (
                  <i
                    key={n}
                    style={{
                      height:
                        Math.max(5, (100 * v) / Math.max(1, ...bars)) + "%",
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mh-grid">
        <section className="mh-card">
          <div className="mh-toolbar">
            <h2>Activity</h2>
            <div className="period" aria-label="Reporting period">
              {[4, 8, 12].map((n) => (
                <button
                  key={n}
                  aria-pressed={period === n}
                  onClick={() => setPeriod(n)}
                >
                  {n}w
                </button>
              ))}
            </div>
          </div>
          <div className="mh-switch">
            {activity.map(({ name: t }) => (
              <button
                key={t}
                aria-pressed={metric === t}
                onClick={() => selectMetric(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="mh-totals">
            <span>
              <b>{total}</b>Total
            </span>
            <span>
              <b>{(total / period).toFixed(1)}</b>Weekly average
            </span>
            <span>
              <b>{peak.count ? peak.label : "—"}</b>Peak week
            </span>
          </div>
          <ActivityChart
            key={period}
            weeks={weeks}
            metric={metric}
            compare={compare.name}
          />
        </section>
        <section className="mh-card mh-portfolio">
          <div className="mh-toolbar">
            <h2>Competitions</h2>
            <Go className="mh-link" to={{ tab: "competitions" }}>
              Manage →
            </Go>
          </div>
          <div
            className="mh-ring"
            style={{
              background: `conic-gradient(#6254cf ${percent}%, #eae8f6 0)`,
            }}
          >
            <strong>
              {scored}
              <small>Scored</small>
            </strong>
          </div>
          <div className="mh-totals">
            <span>
              <b>{simulation ? 3 : hosted.length}</b>Hosted
            </span>
            <span>
              <b>{simulation ? 50 : entries.length}</b>Submitted
            </span>
            <span>
              <b>{waiting}</b>
              To review
            </span>
          </div>
        </section>
      </div>
      <div className="mh-grid">
        <section className="mh-card">
          <h2>Session breakdown</h2>
          {statuses.map((s) => (
            <div className="distribution" key={s.name}>
              <span>{s.name}</span>
              <progress
                max={simulation ? 72 : Math.max(1, sessions.length)}
                value={s.count}
              />
              <b>{s.count}</b>
            </div>
          ))}
        </section>
        <section className="mh-card">
          <h2>Student ratings</h2>
          {ratings.map((n, i) => (
            <div className="distribution" key={i}>
              <RatingStars rating={5 - i} />
              <progress
                max={simulation ? 20 : Math.max(1, reviews.length)}
                value={n}
              />
              <b>{n}</b>
            </div>
          ))}
        </section>
      </div>
      {simulation && <h2>Live requests and sessions</h2>}
      <div className="mh-grid mh-followup">
        <section className="mh-card">
          <h2>Pending requests · {pending.length + meetingRequests.length}</h2>
          {meetingRequests.map((b) => (
            <article key={String(b.id)}>
              <b>{live.nameOf(b.studentId)}</b>
              <p>
                {b.topic} · {showTime(b.startsAt)}
              </p>
              <Go className="mh-link" to={{ tab: "meetings", item: b.id }}>
                Review meeting request
              </Go>
            </article>
          ))}
          {pending.map((r) => (
            <article key={String(r.id)}>
              <b>{live.nameOf(r.studentId)}</b>
              <p>{r.projectSummary}</p>
              <p>{r.note}</p>
              <AnswerRequest request={r} />
            </article>
          ))}
          {!pending.length && !meetingRequests.length && (
            <p>You’re caught up.</p>
          )}
        </section>
        <section className="mh-card">
          <h2>Upcoming sessions</h2>
          {upcoming.map((b) => (
            <article key={String(b.id)}>
              <b>{b.topic}</b>
              <p>
                {live.nameOf(b.studentId)} · {showTime(b.startsAt)}
              </p>
              <Go className="mh-link" to={{ tab: "meetings", item: b.id }}>
                Session details
              </Go>
            </article>
          ))}
          {!upcoming.length && <p>No sessions scheduled.</p>}
        </section>
        <section className="mh-card">
          <h2>Student feedback</h2>
          {reviews.map((r) => (
            <article key={String(r.id)}>
              <div className="review-author">
                <Avatar
                  name={live.nameOf(r.reviewerId)}
                  photo={live.profileOf(r.reviewerId)?.photoUrl}
                />
                <div>
                  {live.nameOf(r.reviewerId)}
                  <RatingStars rating={r.rating} />
                </div>
              </div>
              <p>{r.comment}</p>
            </article>
          ))}
          {!reviews.length && <p>No reviews yet.</p>}
        </section>
      </div>
    </>
  );
}
