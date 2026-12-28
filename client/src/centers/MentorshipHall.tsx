import { demoCompetitions } from "./demos";
import { rankMentor } from "../lib/mentorFit";
import { ArrowLeft, Clock3, Star } from "lucide-react";
import { useMember, useNow } from "../lib/live";
import {
  availability,
  hallMentors,
  isLocalMockMentor,
  metrics,
  matchPrompts,
  universityLogo,
  smartPeopleSearch,
  type Person,
} from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms } from "../lib/time";
import { places } from "../places";
import { AtriaLogo } from "../ui/AtriaLogo";
import { Avatar } from "../ui/Avatar";
import { Heading } from "./Heading";
import { HallLayout } from "./HallSidebar";
import { DemoMatchBadge, MatchRing } from "./MatchRing";
import { MemberPage } from "./MemberPage";
import {
  MentorDetail,
  SampleMentor,
  sampleMentor,
  sampleMentorKeys,
} from "./MentorDetail";
import { matchesMentor, MentorFilters } from "./MentorFilters";
import { MentorshipPage, Mentorships } from "./MentorshipPage";
import { MentorRequests, StudentRequests } from "./Requests";
import { latestRequest } from "./requestState";
import { Save } from "./Save";
import { Tabs, usePeople, type Tab } from "./Tools";

export function MentorshipHall() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const id = query.id("item") ?? query.id("person");
  const people = hallMentors(live, now);
  const sampleKey = sampleMentorKeys.find((key) => key === query.get("sample"));
  const picked = people.find((p) => p.id === id);
  const member = id === undefined ? undefined : live.profileOf(id);
  if (
    sampleKey ||
    picked ||
    (member && !isLocalMockMentor(member.userId, member.displayName))
  ) {
    return (
      <>
        <header className="hall-profile-header">
          <a className="hall-brand" href="/dashboard?fromHall=mentorship">
            <AtriaLogo /> Atria
          </a>
          <Heading title={places[0]} />
          <Go className="back mentor-list-back" to={{ tab: "discover" }}>
            <ArrowLeft aria-hidden="true" /> Back to mentor list
          </Go>
        </header>
        {sampleKey ? (
          <SampleMentor sampleKey={sampleKey} />
        ) : picked ? (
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
  const tabs =
    live.role === "Mentor"
      ? [requests, active, discover, saved]
      : live.role === "Student"
        ? [discover, requests, active, saved]
        : [discover, saved];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? tabs[0].id;
  return (
    <HallLayout center={0}>
      <Heading title={places[0]} />
      {id !== undefined && (
        <p className="notice">That person isn't on Atria anymore.</p>
      )}
      <div className="mentorship-tabs">
        <Tabs tabs={tabs} current={tab} />
      </div>
      {tab === "active" ? (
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
          Can’t find a professor you like on our platform?{" "}
          <a href="/centers/community?tab=professors">
            Explore our curated database of professors you can reach out to
            through Atria!
          </a>
        </p>
      )}
    </HallLayout>
  );
}

function Directory({
  tab,
  people: members,
}: {
  tab: string;
  people: Person[];
}) {
  const now = useNow();
  const live = useMember();
  const all =
    tab === "discover"
      ? [
          ...members,
          ...sampleMentorKeys
            .filter((key) => !members.length || key.startsWith("demo-"))
            .map((key) => rankMentor(live, sampleMentor(key, now), now)),
        ]
      : members;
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
          <MentorCard key={p.key} person={p} sample={p.id === 0n} />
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

export function MentorCard({
  person: p,
  sample = false,
}: {
  person: Person;
  sample?: boolean;
}) {
  const live = useMember();
  const now = useNow();
  const outreach = p.kind === "Professor";
  const prompts = matchPrompts(live, p);
  const logo = universityLogo(p.org);
  const status =
    sample || outreach ? undefined : latestRequest(live, p.id)?.status.tag;
  const hasMatch =
    sample ||
    live.recommendations.some(
      (r) => r.kind.tag === p.kind && r.targetId === p.id,
    );
  const contest =
    sample || outreach
      ? undefined
      : live.competitions.find(
          (c) =>
            c.hostId === p.id &&
            c.spots > 0 &&
            c.status.tag === "Open" &&
            ms(c.deadline) > now,
        );
  const demo = sample && demoCompetitions.find((c) => c.key === p.key);
  const eventHref = demo
    ? "/centers/competitions?demo=" + demo.key
    : contest
      ? "/centers/competitions?item=" + contest.id
      : undefined;
  return (
    <div
      className={
        "card mentor-directory-card" +
        (eventHref ? " hosting-card" : "") +
        (sample ? " demo-score-card" : "")
      }
    >
      <Go
        to={
          outreach
            ? { tab: "professors", faculty: p.id }
            : sample
              ? { sample: p.key }
              : { item: p.id }
        }
      >
        <div className="identity">
          <Avatar name={p.name} photo={p.photo} />
          <div className="mentor-card-name">
            <h2>{p.name}</h2>
            {sample && <small>Demo profile</small>}
            <p>{p.field}</p>
            {p.org && (
              <small>
                {logo && <img className="school-mark" alt="" src={logo} />}
                {p.org}
              </small>
            )}
          </div>
          {!sample && !eventHref && hasMatch && <MatchRing score={p.total} />}
        </div>
        {!outreach && (!eventHref || sample) && (
          <div className="availability">
            <span>
              <Clock3 aria-hidden="true" />
              {eventHref ? p.mode : availability(p.slots)[0] + " · " + p.mode}
            </span>
            {p.rating > 0 ? (
              <b>
                <Star className="mentor-rating-star" aria-hidden="true" />
                <span aria-label={`${p.rating.toFixed(1)} out of 5 stars`}>
                  {p.rating.toFixed(1)}
                </span>
              </b>
            ) : (
              <small>No ratings yet</small>
            )}
          </div>
        )}
        <p className="mentor-overview">
          {p.bio || p.headline || p.career || p.field || "No overview yet."}
        </p>
        {eventHref ? (
          <strong>{demo ? demo.title : contest?.title}</strong>
        ) : hasMatch ? (
          <ul className="mentor-match-bars" aria-label="Match breakdown">
            {metrics.map((label, index) => {
              const score = p.parts[index];
              if (prompts[index])
                return (
                  <li key={label} className="match-missing">
                    <span>{label}</span>
                    <em>{prompts[index]}</em>
                  </li>
                );
              return (
                <li key={label}>
                  <span>{label}</span>
                  <span className="mentor-match-track" aria-hidden="true">
                    <span style={{ width: `${score}%` }} />
                  </span>
                  <b>{score}%</b>
                </li>
              );
            })}
          </ul>
        ) : (
          <small>Match unavailable</small>
        )}
        {outreach ? (
          <div className="mentor-card-status">{p.career}</div>
        ) : (
          !sample &&
          !eventHref && (
            <div className="mentor-card-status">
              {status && status !== "Withdrawn"
                ? status
                : p.full
                  ? "Not taking requests"
                  : "Direct mentorship"}
              {p.popular && <small>Highly requested</small>}
            </div>
          )
        )}
      </Go>
      {sample && <DemoMatchBadge score={p.total} />}
      {eventHref && (
        <a className="dark competition-link" href={eventHref}>
          View competition →
        </a>
      )}
      {!sample && <Save person={p} />}
    </div>
  );
}
