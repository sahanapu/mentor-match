import { Clock3, Star } from "lucide-react";
import { useMember, useNow } from "../lib/live";
import {
  availability,
  mentors,
  metrics,
  smartPeopleSearch,
  type Person,
} from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms, showDay } from "../lib/time";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { Heading } from "./Heading";
import { MatchRing } from "./MatchRing";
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

function isLocalMockMentor(id: bigint, name: string) {
  return (
    (id === 3n && name === "Mira Vale") || (id === 4n && name === "Theo Rowan")
  );
}

export function MentorshipHall() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const id = query.id("item") ?? query.id("person");
  const people = mentors(live, now).filter(
    (p) => !isLocalMockMentor(p.id, p.name),
  );
  const sampleKey = sampleMentorKeys.find((key) => key === query.get("sample"));
  if (sampleKey) return <SampleMentor sampleKey={sampleKey} />;
  const picked = people.find((p) => p.id === id);
  if (picked) return <MentorDetail person={picked} people={people} />;
  const member = id === undefined ? undefined : live.profileOf(id);
  if (member && !isLocalMockMentor(member.userId, member.displayName))
    return <MemberPage profile={member} />;
  const mentorship = live.requests.find((r) => r.id === query.id("with"));
  if (mentorship && ["Accepted", "Ended"].includes(mentorship.status.tag))
    return <MentorshipPage key={String(mentorship.id)} request={mentorship} />;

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
    <div className="mentorship-hall">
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
          Looking for a research opportunity?{" "}
          <a href="/centers/community?tab=professors">
            Find professors in {places[3]}
          </a>
          .
        </p>
      )}
    </div>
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
  const all =
    tab === "discover"
      ? [...members, ...sampleMentorKeys.map((key) => sampleMentor(key, now))]
      : members;
  const { people, tools, chips } = usePeople(all, "Search mentors, skills…", {
    FilterPanel: MentorFilters,
    matches: matchesMentor,
    find: smartPeopleSearch,
  });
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
  const status = sample ? undefined : latestRequest(live, p.id)?.status.tag;
  const hasMatch =
    sample ||
    live.recommendations.some(
      (r) => r.kind.tag === "Mentor" && r.targetId === p.id,
    );
  const contest = sample
    ? undefined
    : live.competitions.find(
        (c) =>
          c.hostId === p.id &&
          c.spots > 0 &&
          c.status.tag === "Open" &&
          ms(c.deadline) > now,
      );
  return (
    <div className="card mentor-directory-card">
      <Go to={sample ? { sample: p.key } : { item: p.id }}>
        <div className="identity">
          <Avatar name={p.name} photo={p.photo} />
          <div className="mentor-card-name">
            <h2>{p.name}</h2>
            <p>{p.field}</p>
            {p.org && <small>{p.org}</small>}
          </div>
          {hasMatch && <MatchRing score={p.total} />}
        </div>
        <div className="availability">
          <span>
            <Clock3 aria-hidden="true" />
            {availability(p.slots)[0]} · {p.mode}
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
        <p className="mentor-overview">
          {p.bio || p.headline || p.career || p.field || "No overview yet."}
        </p>
        {hasMatch ? (
          <ul className="mentor-match-bars" aria-label="Match breakdown">
            {metrics.slice(1).map((label, index) => {
              const score = p.parts[index + 1];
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
        {!sample && (
          <div className="mentor-card-status">
            {status && status !== "Withdrawn"
              ? status
              : p.full
                ? "Not taking requests"
                : contest
                  ? "Also mentors by competition"
                  : "Direct mentorship"}
            {contest ? (
              <small>
                {contest.title} · {showDay(contest.deadline)}
              </small>
            ) : (
              p.popular && <small>Highly requested</small>
            )}
          </div>
        )}
      </Go>
      {!sample && <Save person={p} />}
    </div>
  );
}
