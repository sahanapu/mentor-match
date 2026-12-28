import { useState } from "react";
import { ArrowUpRight, Plus } from "lucide-react";
import type { Competition } from "../module_bindings/types";
import { useMember, useNow, type Member } from "../lib/live";
import { Go, useQuery } from "../lib/query";
import { ms, showDeadline } from "../lib/time";
import { places } from "../places";
import { Modal } from "../ui/Modal";
import { demoCompetitions, demoEntries, enterDemoCompetition } from "./demos";
import { CompetitionDetail } from "./CompetitionDetail";
import { CompetitionForm } from "./CompetitionForm";
import { ExternshipForm, Externships } from "./Externships";
import { Heading } from "./Heading";
import { Poster } from "./Poster";
import { Find, Tabs, type Tab } from "./Tools";

const isOpen = (c: Competition, now: number) =>
  c.status.tag === "Open" && ms(c.deadline) > now;

export const prizeText = (c: Competition) =>
  c.spots > 0
    ? `${c.spots} mentorship ${c.spots === 1 ? "spot" : "spots"}`
    : c.prizeText;

/** Where this person stands in a competition, or what it offers. */
function standing(live: Member, c: Competition) {
  if (c.hostId === live.me.id) {
    const count = live.hostSubmissions.filter(
      (s) => s.competitionId === c.id && s.link,
    ).length;
    return `${count} ${count === 1 ? "entry" : "entries"}`;
  }
  const entry = live.mySubmissions.find((s) => s.competitionId === c.id);
  if (!entry) return prizeText(c);
  if (entry.placement)
    return ["1st", "2nd", "3rd"][entry.placement - 1] + " place";
  if (entry.selected) return "Selected";
  if (entry.score !== undefined) return entry.score + " out of 100";
  return entry.link ? "Submitted" : "Registered";
}

export function CompetitionCenter() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const [entries, setEntries] = useState(() => demoEntries(live.me.id));
  const demo = demoCompetitions.find(
    (contest) => contest.key === query.get("demo"),
  );
  if (demo)
    return (
      <>
        <Go className="crumb" to={{}}>
          Back to competitions
        </Go>
        <Heading title={demo.title} />
        <article className="card">
          <small>Demo competition</small>
          <p>{demo.prompt}</p>
          <p>
            Prize for the winner: a one-on-one mentorship session with{" "}
            {demo.mentor.name}.
          </p>
          <p>
            <a href={"/centers/mentorship?sample=" + demo.key}>
              View host profile
            </a>
          </p>
          <button
            className="dark"
            disabled={entries.includes(demo.key)}
            onClick={() => {
              enterDemoCompetition(live.me.id, demo.key);
              setEntries(demoEntries(live.me.id));
            }}
          >
            {entries.includes(demo.key)
              ? "Demo entry registered"
              : "Enter demo competition"}
          </button>
        </article>
      </>
    );
  const id = query.id("item");
  const picked = live.competitions.find((c) => c.id === id);
  if (picked) return <CompetitionDetail contest={picked} />;

  const hosts = live.role === "Mentor" || live.role === "Company";
  const tabs: Tab[] = [
    { id: "explore", label: "Explore" },
    { id: "hackathons", label: "Hackathons" },
    ...(live.role === "Admin"
      ? []
      : [{ id: "entries", label: hosts ? "My competitions" : "My entries" }]),
    { id: "externships", label: "Externships" },
  ];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? "explore";
  const inTab = (c: Competition) => {
    if (tab === "entries")
      return hosts
        ? c.hostId === live.me.id
        : live.mySubmissions.some((s) => s.competitionId === c.id);
    if (tab === "hackathons" && !/hackathon/i.test(c.category)) return false;
    return isOpen(c, now);
  };
  const rows = live.competitions
    .filter(inTab)
    .filter((c) =>
      [c.category, c.title, c.field, live.nameOf(c.hostId), c.prompt]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
    )
    .sort(
      (a, b) =>
        +isOpen(b, now) - +isOpen(a, now) || ms(a.deadline) - ms(b.deadline),
    );
  const demos = demoCompetitions.filter(
    (contest) =>
      (tab === "explore" ||
        (tab === "entries" && entries.includes(contest.key))) &&
      [contest.title, contest.mentor.name, contest.mentor.field, contest.prompt]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
  );
  const canCreate = tab === "externships" ? live.role === "Company" : hosts;
  return (
    <>
      <Heading title={places[1]} />
      <div className="tools flex">
        <Tabs tabs={tabs} current={tab} />
        <Find
          placeholder={
            tab === "externships" ? "Search externships" : "Search challenges"
          }
          value={text}
          change={setText}
        />
        {canCreate && (
          <button onClick={() => setCreating(true)}>
            <Plus />{" "}
            {tab === "externships" ? "New externship" : "New challenge"}
          </button>
        )}
      </div>
      {tab === "externships" ? (
        <Externships text={text} />
      ) : (
        <div className="events">
          {rows.map((c) => (
            <Go key={String(c.id)} to={{ item: c.id }} className="event">
              <Poster id={c.id} />
              <div>
                <small>
                  {c.category} · {live.nameOf(c.hostId)}
                </small>
                <h2>{c.title}</h2>
                <p>{c.prompt.split(/(?<=[.!?])\s/)[0]}</p>
              </div>
              <div>
                <b>
                  {isOpen(c, now) ? showDeadline(c.deadline, now) : "Closed"}
                </b>
                <p>{standing(live, c)}</p>
                <span className="dark">
                  {c.hostId === live.me.id
                    ? "Evaluate entries"
                    : "View competition"}{" "}
                  <ArrowUpRight />
                </span>
              </div>
            </Go>
          ))}
          {demos.map((contest) => (
            <Go key={contest.key} to={{ demo: contest.key }} className="event">
              <Poster id={BigInt(contest.key.split("-")[1])} />
              <div>
                <small>Demo competition · {contest.mentor.name}</small>
                <h2>{contest.title}</h2>
                <p>{contest.prompt}</p>
              </div>
              <div>
                <b>One-on-one mentorship</b>
                <p>Prize for the winner</p>
                <span className="dark">
                  View competition <ArrowUpRight />
                </span>
              </div>
            </Go>
          ))}
          {!rows.length && !demos.length && (
            <p className="empty">
              {text
                ? "Nothing matches your search."
                : tab === "entries"
                  ? hosts
                    ? "You haven't started a competition yet."
                    : "You haven't entered a competition yet."
                  : "No open competitions here yet."}
            </p>
          )}
        </div>
      )}
      {creating && (
        <Modal close={() => setCreating(false)}>
          {tab === "externships" ? (
            <ExternshipForm done={() => setCreating(false)} />
          ) : (
            <CompetitionForm done={() => setCreating(false)} />
          )}
        </Modal>
      )}
    </>
  );
}
