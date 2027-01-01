/** The mentor dashboard: the sidebar and the page picked in it. */
import { useEffect, useState, useSyncExternalStore } from "react";
import { MentorCompetitions } from "./MentorCompetitions";
import { useReducer } from "spacetimedb/react";
import {
  Trophy,
  CalendarDays,
  CalendarClock,
  Menu,
  BarChart3,
  MessagesSquare,
  Users,
} from "lucide-react";
import { reducers } from "../module_bindings";
import { unreadChats } from "../lib/chats";
import { useMember } from "../lib/live";
import { Go, go, useQuery } from "../lib/query";
import { resetIdentity } from "../lib/conn";
import { useAction } from "../lib/action";
import { ms } from "../lib/time";
import { Frame } from "../ui/Frame";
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
import { MemberPage } from "../centers/MemberPage";
import { MentorshipPage, Mentorships } from "../centers/MentorshipPage";
import { MentorRequests } from "../centers/Requests";
import { MentorResumeReviews } from "../centers/ResumeReviews";
import { nextFromUrl } from "../campus/pages";
import { AccountSettings } from "./AccountSettings";
import { ProfileForm } from "./ProfileForm";
import "../centers/conference.css";
import "./home.css";
import { MentorOverview } from "./MentorOverview";
import { Availability } from "./WeeklySchedule";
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
  requests: "Mentorship requests",
  resumes: "Résumé reviews",
};
export default function MentorHome() {
  const live = useMember(),
    query = useQuery();
  const { profile, profileOf, requests } = live;
  // How many things wait on each page, for the dots in the sidebar.
  const waiting: Record<string, number> = {
    overview:
      requests.filter(
        (r) => r.status.tag === "Pending" && r.mentorId === live.me.id,
      ).length +
      live.resumeReviews.filter((r) => r.status.tag === "Waiting").length,
    meetings: live.bookings.filter(
      (b) => b.status.tag === "Proposed" && live.studentSent(b.id),
    ).length,
    messages: unreadChats(live),
  };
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
  const conferenceLink = location.pathname === "/centers/conferences";
  const competitionLink = location.pathname === "/centers/competitions";
  const named = query.get("tab") || query.get("panel");
  const destination =
    named ||
    (conferenceLink ? "meetings" : competitionLink ? "competitions" : "");
  // Messages and scheduling also use `with`, but those links always name a tab.
  const mentorship = named
    ? undefined
    : requests.find((r) => r.id === query.id("with"));
  const personId = named ? undefined : query.id("person");
  const person = personId === undefined ? undefined : profileOf(personId);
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
        counts={Object.fromEntries(
          pages.map(([id], index) => [index, waiting[id] ?? 0]),
        )}
        navigation={{
          items: pages.map(([, label, icon]) => ({ label, icon })),
          profile: pages.length,
          logout: pages.length + 1,
          busy,
        }}
      />
      <Problem text={error} />
      {!mentorship && !person && (
        <div className="mh-title">
          <h1>{title}</h1>
        </div>
      )}
      {mentorship ? (
        <MentorshipPage key={String(mentorship.id)} request={mentorship} />
      ) : person ? (
        <MemberPage profile={person} />
      ) : tab === "requests" ? (
        <MentorRequests />
      ) : tab === "resumes" ? (
        <MentorResumeReviews />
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
            Account settings
          </Go>
        </div>
      ) : tab === "forum" ? (
        <div className="group-forum">
          <Discussions tabs={null} />
        </div>
      ) : tab === "messages" ? (
        <ConferenceMessages />
      ) : (
        <MentorOverview />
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
