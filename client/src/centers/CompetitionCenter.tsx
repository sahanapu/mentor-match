import { Guide, guideFor } from "./CompetitionGuides";
import {
  briefs,
  ProjectEntry,
  ProjectView,
  type Project,
} from "./ProjectEntry";
import "./competitions.css";
import { useState } from "react";
import {
  ArrowUpRight,
  Plus,
  Bookmark,
  Trophy,
  Clock3,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import type { Competition } from "../module_bindings/types";
import { useMember, useNow, type Member } from "../lib/live";
import { Go, useQuery } from "../lib/query";
import { ms, showDeadline } from "../lib/time";
import { places } from "../places";
import { Modal } from "../ui/Modal";
import { demoCompetitions, demoEntries, enterDemoCompetition } from "./demos";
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
  const [field, choose] = useState("");
  const [order, sort] = useState("Closing soon");
  const [slide, turn] = useState(0);
  const store = "atria-bookmarks-" + live.me.id;
  const [saved, save] = useState<string[]>(() =>
    JSON.parse(localStorage.getItem(store) ?? "[]"),
  );
  const [epoch] = useState(() => {
    const key = "atria-demo-season";
    const value = Number(localStorage.getItem(key)) || Date.now();
    localStorage.setItem(key, String(value));
    return value;
  });
  const samples = demoCompetitions.map((d, i) => ({
    ...d,
    deadline: epoch + (7 + i * 4) * 86400000,
    kind: [0, 4, 6].includes(i) ? "Hackathon" : "Challenge",
  }));
  const demo = samples.find((d) => d.key === query.get("demo"));
  if (demo)
    return (
      <SamplePage
        key={demo.key}
        demo={demo}
        registered={entries.includes(demo.key)}
        register={() => {
          enterDemoCompetition(live.me.id, demo.key);
          setEntries(demoEntries(live.me.id));
        }}
      />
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
    { id: "saved", label: "Saved" },
    { id: "externships", label: "Externships" },
  ];
  const tab = tabs.find((t) => t.id === query.get("tab"))?.id ?? "explore";
  const contests = [
    ...live.competitions.map((c) => ({
      key: String(c.id),
      to: { item: c.id },
      art: c.id,
      title: c.title,
      field: c.field,
      kind: c.category,
      host: live.nameOf(c.hostId),
      deadline: ms(c.deadline),
      open: isOpen(c, now),
      entered: hosts
        ? c.hostId === live.me.id
        : live.mySubmissions.some((s) => s.competitionId === c.id),
      prize: standing(live, c),
      prompt: c.prompt,
      remaining: isOpen(c, now) ? showDeadline(c.deadline, now) : "Closed",
    })),
    ...samples.map((d) => ({
      key: d.key,
      to: { demo: d.key },
      art: BigInt(d.key.split("-")[1]),
      title: d.title,
      field: d.mentor.field,
      kind: d.kind + " · Demo",
      host: d.mentor.name,
      deadline: d.deadline,
      open: d.deadline > now,
      entered: entries.includes(d.key),
      prize:
        tab === "entries"
          ? localStorage.getItem("atria-project-" + live.me.id + "-" + d.key)
            ? "Submitted"
            : localStorage.getItem(
                  "atria-project-" + live.me.id + "-" + d.key + "-draft",
                )
              ? "Draft"
              : "Registered"
          : guideFor(d.key).session,
      prompt: d.prompt,
      remaining:
        d.deadline > now
          ? Math.ceil((d.deadline - now) / 86400000) + " days left"
          : "Closed",
    })),
  ];
  const pool = contests.filter((c) =>
    tab === "saved"
      ? saved.includes(c.key)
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
  const feature =
    tab === "explore" && !text && !active && pool.length
      ? pool[slide % pool.length]
      : undefined;
  const canCreate = tab === "externships" ? live.role === "Company" : hosts;
  return (
    <>
      <Heading title={places[1]} />
      {feature && (
        <div className="arena feature">
          <Ribbon />
          <Go to={feature.to}>
            <small>Featured · {feature.kind}</small>
            <h2>{feature.title}</h2>
            <span>
              View competition <ArrowUpRight size={16} />
            </span>
          </Go>
          {pool.length > 1 && (
            <div>
              <button
                aria-label="Previous competition"
                onClick={() => turn((slide + pool.length - 1) % pool.length)}
              >
                <ChevronLeft />
              </button>
              <button
                aria-label="Next competition"
                onClick={() => turn((slide + 1) % pool.length)}
              >
                <ChevronRight />
              </button>
            </div>
          )}
        </div>
      )}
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
          <div className="arena-filters">
            <b>
              {rows.length} {rows.length === 1 ? "competition" : "competitions"}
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
          {rows.map((c) => (
            <article key={c.key}>
              <Go to={c.to}>
                {c.key.startsWith("demo-") ? (
                  <img
                    className="challenge-cover"
                    alt=""
                    src={"/challenges/" + c.key + ".svg"}
                  />
                ) : (
                  <Poster id={c.art} />
                )}
                <div>
                  <small>
                    {c.kind} · {c.host}
                  </small>
                  <h2>{c.title}</h2>
                  <span>{c.field}</span>
                </div>
                <div className="arena-meta">
                  <b>
                    <Clock3 />
                    {c.remaining}
                  </b>
                  <strong>
                    <Trophy />
                    {c.prize}
                  </strong>
                </div>
              </Go>
              <button
                aria-label={"Save " + c.title}
                aria-pressed={saved.includes(c.key)}
                onClick={() => {
                  const next = saved.includes(c.key)
                    ? saved.filter((k) => k !== c.key)
                    : [...saved, c.key];
                  localStorage.setItem(store, JSON.stringify(next));
                  save(next);
                }}
              >
                <Bookmark
                  fill={saved.includes(c.key) ? "currentColor" : "none"}
                />
              </button>
            </article>
          ))}
          {!rows.length && (
            <p className="empty">
              {text || active
                ? "No matches."
                : tab === "saved"
                  ? "No saved competitions yet."
                  : tab === "entries"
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

function Ribbon({ shape = 1 }: { shape?: number }) {
  return (
    <iframe
      className="arena-fluid"
      tabIndex={-1}
      aria-hidden="true"
      title="Iridescent ribbon"
      src={"/iridescent-ribbon/index.html?layout=profile&shape=" + shape}
    />
  );
}
function SamplePage({
  demo,
  registered,
  register,
}: {
  demo: (typeof demoCompetitions)[number] & { deadline: number; kind: string };
  registered: boolean;
  register: () => void;
}) {
  const live = useMember(),
    now = useNow();
  const storage = "atria-project-" + live.me.id + "-" + demo.key;
  const guide = guideFor(demo.key);
  const brief = { ...briefs[demo.key], extra: guide.extra };
  const [editing, edit] = useState(false);
  function openEntry() {
    edit(true);
    requestAnimationFrame(() =>
      document.getElementById("entry-form")?.scrollIntoView({ block: "start" }),
    );
  }
  const date = (days: number) =>
    new Date(demo.deadline + days * 86400000).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });

  const [project, set] = useState<Project | null>(() =>
    JSON.parse(localStorage.getItem(storage) ?? "null"),
  );
  return (
    <>
      <Go className="crumb" to={{}}>
        ← All competitions
      </Go>
      <div className="arena">
        <Ribbon shape={Number(demo.key.split("-")[1]) + 1} />
        <div>
          <small>{demo.kind} · Demo</small>
          <h1>{demo.title}</h1>
          <p className="tagline">{demo.prompt}</p>
        </div>
      </div>
      <nav aria-label="Challenge sections" className="challenge-links">
        {["Overview", "Requirements", "Awards", "Judges"].map((t) => (
          <a key={t} href={"#" + t.toLowerCase()}>
            {t}
          </a>
        ))}
      </nav>
      <div className="arena-detail">
        <section id="entry-form">
          <a href={"/centers/mentorship?sample=" + demo.key}>
            <img alt="" src={demo.mentor.photo} />
            {demo.mentor.name} ↗
          </a>

          {project ? (
            <>
              <h2>Submitted</h2>
              <ProjectView project={project} questions={brief.questions} />
            </>
          ) : editing && registered && now < demo.deadline ? (
            <ProjectEntry
              storage={storage}
              brief={brief}
              submit={(p) => {
                localStorage.setItem(storage, JSON.stringify(p));
                localStorage.removeItem(storage + "-draft");
                set(p);
                window.scrollTo(0, 0);
              }}
            />
          ) : null}
          <Guide id={demo.key} />
        </section>
        <aside>
          <img
            className="challenge-banner"
            alt=""
            src={"/challenges/" + demo.key + ".svg"}
          />
          <div className="guide-mark">
            <span style={{ background: guide.color }}>
              <guide.icon size={26} />
            </span>
            <div>
              <strong>{demo.mentor.field}</strong>
              <small>Online · Up to {guide.team} per team</small>
            </div>
          </div>
          <small>First place</small>
          <b>{guide.session}</b>
          <small>Deadline</small>
          <b>
            {new Date(demo.deadline).toLocaleDateString(undefined, {
              month: "long",
              day: "numeric",
              year: "numeric",
              hour: "numeric",
              minute: "2-digit",
            })}
          </b>
          <details>
            <summary>Schedule</summary>
            <p>Entries close · {date(0)}</p>
            <p>
              Judging · {date(1)} to {date(6)}
            </p>
            <p>Results · {date(7)}</p>
          </details>
          {project ? (
            <Go to={{ tab: "entries" }}>My entries →</Go>
          ) : now >= demo.deadline ? (
            <b>Closed</b>
          ) : !registered ? (
            <button
              className="dark"
              onClick={() => {
                register();
                openEntry();
              }}
            >
              Register
            </button>
          ) : (
            <button className="dark" onClick={openEntry}>
              Continue submission
            </button>
          )}
          <small>Demo · Saved on this device</small>
        </aside>
      </div>
    </>
  );
}
