import { JudgePicker } from "../centers/JudgePicker";
import { useState } from "react";
import { ArrowLeft, Plus, Trophy } from "lucide-react";
import { Go, useQuery } from "../lib/query";
import { useMember, useNow } from "../lib/live";
import { showTime, ms } from "../lib/time";
import { CompetitionDetail } from "../centers/CompetitionDetail";
import { CompetitionForm } from "../centers/CompetitionForm";
import { PrizeList, readPrizes } from "../centers/CompetitionPrizes";
import { HostPanel } from "../centers/HostPanel";
import { say } from "../lib/toast";

export function MentorCompetitions() {
  const live = useMember(),
    query = useQuery(),
    now = useNow();
  const [filter, setFilter] = useState("All");
  const mine = live.competitions
    .filter(
      (c) =>
        c.hostId === live.me.id ||
        live.judges.some(
          (j) => j.competitionId === c.id && j.judgeId === live.me.id,
        ),
    )
    .sort((a, b) => Number(b.id - a.id));
  const current = mine.find((c) => c.id === query.id("item"));
  // The public listing has no tab in its address. "Manage" and "Judge" links do.
  if (location.pathname === "/centers/competitions" && !query.get("tab")) {
    const listing = live.competitions.find((c) => c.id === query.id("item"));
    if (listing) return <CompetitionDetail contest={listing} />;
  }
  const back = (
    <Go className="mh-link" to={{ tab: "competitions" }}>
      <ArrowLeft size={16} /> My competitions
    </Go>
  );
  if (query.get("new") === "1")
    return (
      <div className="mh-host">
        {back}
        <section className="mh-card">
          <CompetitionForm done={() => say("Competition published.")} />
        </section>
      </div>
    );
  if (current)
    return (
      <div className="mh-host">
        {back}
        <section className="mh-card">
          <small>
            {current.category} · {current.field}
          </small>
          <h2>{current.title}</h2>
          <p>Deadline · {showTime(current.deadline)}</p>
          <a
            className="mh-link"
            href={"/centers/competitions?item=" + current.id}
          >
            View public listing
          </a>
          <div className="brief-info">
            <p>{current.prompt}</p>
            <h3>Requirements</h3>
            <p>{current.requirements}</p>
            <h3>Judging</h3>
            <p>{current.judging}</p>
            <h3>{current.status.tag === "Closed" ? "Podium" : "Prizes"}</h3>
            <PrizeList
              prizes={readPrizes(current.prizeText)}
              winners={[1, 2, 3].map((place) => {
                const entry = live.hostSubmissions.find(
                  (s) =>
                    s.competitionId === current.id && s.placement === place,
                );
                return entry && live.nameOf(entry.studentId);
              })}
            />
          </div>
        </section>
        <section className="mh-card">
          {current.hostId === live.me.id && current.status.tag === "Open" && (
            <JudgePicker
              contest={current.id}
              selected={live.judges
                .filter((j) => j.competitionId === current.id)
                .map((j) => j.judgeId)}
            />
          )}
          <h2>Submissions</h2>
          <HostPanel key={String(current.id)} contest={current} />
        </section>
      </div>
    );
  const rows = mine
    .map((c) => {
      const entries = live.hostSubmissions.filter(
        (s) => s.competitionId === c.id,
      );
      const submitted = entries.filter((s) => s.link);
      const status =
        c.status.tag === "Closed"
          ? "Closed"
          : ms(c.deadline) <= now
            ? "Judging"
            : "Open";
      return {
        c,
        status,
        registered: entries.length,
        submitted: submitted.length,
        waiting: submitted.filter((s) => s.score === undefined).length,
      };
    })
    .filter((r) => filter === "All" || filter === r.status);
  return (
    <div className="mh-host">
      <div className="mh-toolbar">
        <div className="mh-switch">
          {["All", "Open", "Judging", "Closed"].map((t) => (
            <button
              key={t}
              aria-pressed={filter === t}
              onClick={() => setFilter(t)}
            >
              {t}
            </button>
          ))}
        </div>
        <Go className="mh-primary" to={{ tab: "competitions", new: "1" }}>
          <Plus size={17} /> Host a competition
        </Go>
      </div>
      {!rows.length && (
        <section className="mh-card mh-empty">
          <Trophy size={36} />
          <h2>
            {mine.length
              ? "No competitions in this view"
              : "Host your first competition"}
          </h2>
          {!mine.length && (
            <p>
              Set a brief, choose an award and review student submissions here.
            </p>
          )}
        </section>
      )}
      {rows.map(({ c, status, registered, submitted, waiting }) => (
        <section className="mh-card" key={String(c.id)}>
          <small>
            {c.hostId === live.me.id ? "Host" : "Judge"} · {status} ·{" "}
            {c.category} · {showTime(c.deadline)}
          </small>
          <h2>{c.title}</h2>
          <p>
            {registered} registered · {submitted} submitted
            {status !== "Closed" && " · " + waiting + " awaiting review"}
          </p>
          <Go className="mh-link" to={{ tab: "competitions", item: c.id }}>
            {status === "Closed"
              ? "View results"
              : c.hostId === live.me.id
                ? "Manage competition"
                : "Judge submissions"}
          </Go>
        </section>
      ))}
    </div>
  );
}
