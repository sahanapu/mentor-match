/** Competition Arena: every open competition, and the person's own entries and bookmarks. */
import { guideFor } from "./CompetitionGuides";
import "./competitions.css";
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { Plus, Bookmark } from "lucide-react";
import { reducers } from "../module_bindings";
import type { Competition } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow, type Member } from "../lib/live";
import { isSample } from "../lib/people";
import { Go, useQuery } from "../lib/query";
import { ms, showDeadline } from "../lib/time";
import { places } from "../places";
import { Modal } from "../ui/Modal";
import { Problem } from "../ui/Problem";
import { readPrizes } from "./CompetitionPrizes";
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
    : readPrizes(c.prizeText)[0];

/** Where this person stands in a competition, or what it offers. */
function standing(live: Member, c: Competition) {
  if (c.hostId === live.me.id) {
    const count = live.hostSubmissions.filter(
      (s) => s.competitionId === c.id && s.link,
    ).length;
    return `${count} ${count === 1 ? "entry" : "entries"}`;
  }
  const entry = live.mySubmissions.find((s) => s.competitionId === c.id);
  if (!entry) return guideFor(c, live)?.session ?? prizeText(c);
  if (entry.placement)
    return ["1st", "2nd", "3rd"][entry.placement - 1] + " place";
  if (entry.selected) return "Selected";
  if (entry.score !== undefined) return entry.score + " out of 100";
  if (entry.link) return "Submitted";
  return live.projects.some((p) => p.submissionId === entry.id)
    ? "Draft"
    : "Registered";
}

export function CompetitionCenter() {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const [text, setText] = useState("");
  const [creating, setCreating] = useState(false);
  const [field, choose] = useState("");
  const [order, sort] = useState("Closing soon");
  const bookmark = useReducer(reducers.saveCompetition);
  const { error, run } = useAction();
  const saved = new Set(live.savedCompetitions.map((s) => s.competitionId));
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
    { id: "saved", label: "Saved" },
    { id: "externships", label: "Externships" },
  ];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? "explore";
  const contests = live.competitions.map((c) => ({
    id: c.id,
    cover: guideFor(c, live)?.cover,
    title: c.title,
    field: c.field,
    kind: c.category,
    host:
      live.nameOf(c.hostId) +
      (isSample(live.profileOf(c.hostId)) ? " · Fictional host" : ""),
    deadline: ms(c.deadline),
    open: isOpen(c, now),
    entered: hosts
      ? c.hostId === live.me.id
      : live.mySubmissions.some((s) => s.competitionId === c.id),
    prize: standing(live, c),
    prompt: c.prompt,
    remaining: isOpen(c, now) ? showDeadline(c.deadline, now) : "Closed",
  }));
  const pool = contests.filter((c) =>
    tab === "saved"
      ? saved.has(c.id)
      : tab === "entries"
        ? c.entered
        : c.open && (tab !== "hackathons" || /hackathon/i.test(c.kind)),
  );
  const fields = [...new Set(pool.map((c) => c.field))].sort();
  const active = fields.includes(field) ? field : "";
  const rows = pool
    .filter(
      (c) =>
        (!active || active === c.field) &&
        [c.title, c.field, c.kind, c.host, c.prompt]
          .join(" ")
          .toLowerCase()
          .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) =>
      order === "Title"
        ? a.title.localeCompare(b.title)
        : order === "Closing soon"
          ? a.deadline - b.deadline
          : b.deadline - a.deadline,
    );
  const canCreate = tab === "externships" ? live.role === "Company" : hosts;
  return (
    <>
      <Heading title={places[1]} />
      <div className="tools flex arena-tools">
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
        <div className="arena-list">
          {pool.length > 1 && (
            <div className="arena-filters">
              <b>
                {rows.length}{" "}
                {rows.length === 1 ? "competition" : "competitions"}
              </b>
              <select
                aria-label="Field"
                value={active}
                onChange={(e) => choose(e.target.value)}
              >
                <option value="">All fields</option>
                {fields.map((f) => (
                  <option key={f}>{f}</option>
                ))}
              </select>
              <select
                aria-label="Sort"
                value={order}
                onChange={(e) => sort(e.target.value)}
              >
                <option>Closing soon</option>
                <option>Closing last</option>
                <option>Title</option>
              </select>
            </div>
          )}
          <Problem text={error} />
          {rows.map((c) => (
            <article key={String(c.id)}>
              <Go to={{ item: c.id }}>
                {c.cover ? (
                  <img className="challenge-cover" alt="" src={c.cover} />
                ) : (
                  <Poster id={c.id} />
                )}
                <div>
                  <h2>{c.title}</h2>
                  <small>
                    {c.host} · {c.field}
                  </small>
                </div>
                <div className="arena-meta">
                  <b>{c.remaining}</b>
                  <span>{c.prize}</span>
                </div>
              </Go>
              <button
                aria-label={"Save " + c.title}
                aria-pressed={saved.has(c.id)}
                onClick={() =>
                  void run(() =>
                    bookmark({ competitionId: c.id, saved: !saved.has(c.id) }),
                  )
                }
              >
                <Bookmark fill={saved.has(c.id) ? "currentColor" : "none"} />
              </button>
            </article>
          ))}
          {!rows.length && (
            <p className="empty">
              {text || active
                ? "No matches."
                : tab === "saved"
                  ? "No saved competitions yet."
                  : tab === "entries" && !hosts
                    ? "No entries yet."
                    : "No competitions yet."}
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
