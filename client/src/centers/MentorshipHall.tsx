import { ArrowUpRight, Clock3 } from "lucide-react";
import { useMember, useNow } from "../lib/live";
import { availability, mentors, metrics, type Person } from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms, showDay } from "../lib/time";
import { places } from "../places";
import { Avatar } from "../ui/Avatar";
import { Heading } from "./Heading";
import { MemberPage } from "./MemberPage";
import { MentorDetail } from "./MentorDetail";
import { MentorshipPage, Mentorships } from "./MentorshipPage";
import { MentorRequests, StudentRequests } from "./Requests";
import { latestRequest } from "./requestState";
import { Save } from "./Save";
import { Tabs, usePeople, type Tab } from "./Tools";

export function MentorshipHall() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const people = mentors(live, now);
  const id = query.id("item") ?? query.id("person");
  const picked = people.find((p) => p.id === id);
  if (picked) return <MentorDetail person={picked} people={people} />;
  const member = id === undefined ? undefined : live.profileOf(id);
  if (member) return <MemberPage profile={member} />;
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
    <>
      <Heading title={places[0]} />
      {id !== undefined && (
        <p className="notice">That person isn't on Atria anymore.</p>
      )}
      {tab === "active" ? (
        <>
          <div className="tools flex">
            <Tabs tabs={tabs} current={tab} />
          </div>
          <Mentorships />
        </>
      ) : tab === "requests" ? (
        <>
          <div className="tools flex">
            <Tabs tabs={tabs} current={tab} />
          </div>
          {live.role === "Mentor" ? (
            <MentorRequests />
          ) : (
            <StudentRequests people={people} />
          )}
        </>
      ) : (
        <Directory
          key={tab}
          tabs={tabs}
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
    </>
  );
}

function Directory({
  tabs,
  tab,
  people: all,
}: {
  tabs: Tab[];
  tab: string;
  people: Person[];
}) {
  const { people, tools, chips } = usePeople(all, "Search mentors, skills…");
  return (
    <>
      <div className="tools flex">
        <Tabs tabs={tabs} current={tab} />
        {tools}
      </div>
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
    </>
  );
}

export function MentorCard({ person: p }: { person: Person }) {
  const live = useMember();
  const now = useNow();
  const status = latestRequest(live, p.id)?.status.tag;
  const contest = live.competitions.find(
    (c) =>
      c.hostId === p.id &&
      c.spots > 0 &&
      c.status.tag === "Open" &&
      ms(c.deadline) > now,
  );
  return (
    <div className="card">
      <Go to={{ item: p.id }}>
        <div className="identity">
          <Avatar name={p.name} photo={p.photo} />
          <div>
            <h2>{p.name}</h2>
            <p>{p.field}</p>
            <small>{p.org}</small>
          </div>
        </div>
        <div className="availability">
          <Clock3 />
          {availability(p.slots)[0]} · {p.mode}
          {p.rating > 0 && <b>★ {p.rating.toFixed(1)}</b>}
        </div>
        {live.role === "Student" && (
          <>
            <div className="matchline">
              <b>{p.total}% match</b>
              <div className="gauge">
                <div style={{ width: p.total + "%" }} />
              </div>
            </div>
            <div className="parts">
              {metrics.map((m, i) => (
                <div key={m}>
                  <small>{m}</small>
                  <b>{p.parts[i]}%</b>
                </div>
              ))}
            </div>
          </>
        )}
        <div className="cardfoot">
          <div>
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
          <strong>
            View profile <ArrowUpRight />
          </strong>
        </div>
      </Go>
      <Save person={p} />
    </div>
  );
}
