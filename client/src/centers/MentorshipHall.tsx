/** Mentorship Hall: find a mentor, answer requests, and open a mentorship or a profile. */
import { ArrowLeft } from "lucide-react";
import { useMember, useNow } from "../lib/live";
import {
  availability,
  hallMentors,
  isLocalMockMentor,
  isSample,
  universityLogo,
  smartPeopleSearch,
  type Person,
} from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms } from "../lib/time";
import { places } from "../places";
import { Logo } from "../ui/Logo";
import { Avatar } from "../ui/Avatar";
import { Heading } from "./Heading";
import { HallLayout } from "./HallSidebar";
import { MemberPage } from "./MemberPage";
import { MentorDetail } from "./MentorDetail";
import { matchesMentor, MentorFilters } from "./MentorFilters";
import { MentorshipPage, Mentorships } from "./MentorshipPage";
import { MentorRequests, StudentRequests } from "./Requests";
import { latestRequest } from "./requestState";
import { Save } from "./Save";
import { Tabs, usePeople, type Tab } from "./Tools";
import { Workshops } from "./Workshops";

export function MentorshipHall() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const id = query.id("item") ?? query.id("person");
  const people = hallMentors(live, now);
  const picked = people.find((p) => p.id === id);
  const member = id === undefined ? undefined : live.profileOf(id);
  if (
    picked ||
    (member && !isLocalMockMentor(member.userId, member.displayName))
  ) {
    return (
      <>
        <header className="hall-profile-header">
          <a className="hall-brand" href="/dashboard?fromHall=mentorship">
            <Logo /> MentorshipMatch
          </a>
          <Go className="back" to={{ tab: "discover" }}>
            <ArrowLeft aria-hidden="true" /> All mentors
          </Go>
        </header>
        {picked ? (
          <MentorDetail person={picked} people={people} />
        ) : (
          member && <MemberPage profile={member} />
        )}
      </>
    );
  }
  const mentorship = live.requests.find((r) => r.id === query.id("with"));
  if (mentorship && ["Accepted", "Ended"].includes(mentorship.status.tag))
    return (
      <HallLayout center={0}>
        <MentorshipPage key={String(mentorship.id)} request={mentorship} />
      </HallLayout>
    );

  const waiting = live.requests.filter(
    (r) => r.status.tag === (live.role === "Mentor" ? "Pending" : "Invited"),
  ).length;
  const discover: Tab = { id: "discover", label: "Discover" };
  const requests: Tab = { id: "requests", label: "Requests", count: waiting };
  const active: Tab = {
    id: "active",
    label: live.role === "Mentor" ? "My students" : "My mentors",
  };
  const saved: Tab = { id: "saved", label: "Saved" };
  const workshops: Tab = { id: "workshops", label: "Workshops" };
  const tabs =
    live.role === "Mentor"
      ? [requests, active, discover, saved, workshops]
      : live.role === "Student"
        ? [discover, requests, active, saved, workshops]
        : [discover, saved, workshops];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? tabs[0].id;
  return (
    <HallLayout center={0}>
      <Heading title={places[0]} matching />
      {id !== undefined && (
        <p className="notice">That person isn't on MentorshipMatch anymore.</p>
      )}
      <div className="mentorship-tabs">
        <Tabs tabs={tabs} current={tab} />
      </div>
      {tab === "workshops" ? (
        <Workshops />
      ) : tab === "active" ? (
        <Mentorships />
      ) : tab === "requests" ? (
        live.role === "Mentor" ? (
          <MentorRequests />
        ) : (
          <StudentRequests people={people} />
        )
      ) : (
        <Directory
          key={tab}
          tab={tab}
          people={tab === "saved" ? people.filter((p) => p.saved) : people}
        />
      )}
      {live.role === "Student" && (
        <p className="refer">
          Looking for a professor?{" "}
          <a href="/centers/community?tab=professors">
            Write to one from Outreach Hub.
          </a>
        </p>
      )}
    </HallLayout>
  );
}

function Directory({ tab, people: all }: { tab: string; people: Person[] }) {
  const { people, tools, chips } = usePeople(
    all,
    "Search names, fields, skills…",
    {
      FilterPanel: MentorFilters,
      matches: matchesMentor,
      find: smartPeopleSearch,
    },
  );
  return (
    <div className="mentorship-directory">
      <div className="tools flex">{tools}</div>
      {chips}
      <div className="people">
        {people.map((p) => (
          <MentorCard key={p.key} person={p} />
        ))}
      </div>
      {!people.length && (
        <p className="blank">
          {all.length
            ? "No results here. Clear your search and filters to see everyone."
            : tab === "saved"
              ? "Nobody saved yet. Tap the bookmark on a mentor to keep them here."
              : "No mentors have joined yet. Check back soon."}
        </p>
      )}
    </div>
  );
}

export function MentorCard({ person: p }: { person: Person }) {
  const live = useMember();
  const now = useNow();
  const outreach = p.kind === "Professor";
  const logo = universityLogo(p.org);
  const status = outreach ? undefined : latestRequest(live, p.id)?.status.tag;
  const contest = outreach
    ? undefined
    : live.competitions.find(
        (c) =>
          c.hostId === p.id &&
          c.spots > 0 &&
          c.status.tag === "Open" &&
          ms(c.deadline) > now,
      );
  /** One line on where things stand, only when there is something to say. */
  const note =
    status && status !== "Withdrawn"
      ? ({ Pending: "Request sent", Accepted: "Your mentor" }[
          status as string
        ] ?? status)
      : contest
        ? "Hosting " + contest.title
        : p.full && !outreach
          ? "Not taking requests"
          : "";
  return (
    <div className="card mentor-card">
      <Go to={outreach ? { tab: "professors", faculty: p.id } : { item: p.id }}>
        <div className="identity">
          <Avatar name={p.name} photo={p.photo} />
          <div>
            <h2>{p.name}</h2>
            <p>{outreach ? p.career || p.field : p.field}</p>
            <small>
              {logo && <img className="school-mark" alt="" src={logo} />}
              {isSample(p) ? "Fictional profile" : p.org}
            </small>
          </div>
        </div>
        <p className="mentor-overview">
          {outreach
            ? p.topic.split(/;\s*/).slice(0, 3).join(", ")
            : p.bio || p.headline || p.career}
        </p>
        <div className="mentor-foot">
          {p.reasons[0] && <span>{p.reasons[0]}</span>}
          <small>
            {[
              live.role === "Student" && p.total > 0 && `${p.total}% match`,
              !outreach && availability(p.slots)[0],
              !outreach && p.mode,
              p.rating > 0 && `${p.rating.toFixed(1)} stars`,
            ]
              .filter(Boolean)
              .join(" · ")}
          </small>
          {note && <b>{note}</b>}
        </div>
      </Go>
      <Save person={p} />
    </div>
  );
}
