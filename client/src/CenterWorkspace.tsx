import {
  FiltersPanel,
  facets,
  fits,
  Poster,
  briefs,
  type Filters,
} from "./Directory";

import { Clock3, SlidersHorizontal, CalendarDays } from "lucide-react";
import { useEffect, useState, useRef, type ReactNode } from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  ChartNoAxesCombined,
  Settings2,
  Search,
  X,
  Trophy,
  Mail,
  Video,
} from "lucide-react";
import {
  people,
  match,
  metrics,
  contests,
  read,
  key,
  type Person,
  type Meeting,
  type Entry,
  type sample,
} from "./centerData";
import { places, centerSlugs } from "./places";
import "@fontsource-variable/inter/index.css";
import "./centers.css";

const titles = [...places.slice(0, 3), "Outreach Hall"];
const path = (i: number) =>
  "/centers/" + (i === 3 ? "outreach" : centerSlugs[i]);
const labels = [
  ["Discover", "Requests", "Saved"],
  ["Explore", "Hackathons", "My entries"],
  ["Meetings", "Schedule", "History", "Requests"],
  ["Professors", "Saved", "Outbox"],
];
function Avatar({ p }: { p: Person }) {
  return (
    <span
      className="portrait"
      style={
        p.id < 6
          ? {
              backgroundImage: "url(/mentor" + p.id + ".jpg)",
              backgroundSize: "cover",
            }
          : p.face === undefined
            ? {}
            : {
                backgroundImage: "url(/faces.jpg)",
                backgroundPosition:
                  (p.face % 2) * 100 +
                  "% " +
                  Math.floor(p.face / 2) * 100 +
                  "%",
              }
      }
    >
      {p.id >= 6 &&
        p.face === undefined &&
        p.name
          .replace("Prof. ", "")
          .split(" ")
          .map((w) => w[0])}
    </span>
  );
}
function Modal({
  children,
  close,
}: {
  children: ReactNode;
  close: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <div className="sheet">
        <button className="close" aria-label="Close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  );
}
function Settings({
  profile,
  save,
}: {
  profile: typeof sample;
  save: (v: typeof sample) => void;
}) {
  const [v, set] = useState(profile),
    [msg, setMsg] = useState("");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save(v);
      }}
    >
      <h2>Matching settings</h2>
      <p>
        Your profile and résumé text stay in this browser. Replace the sample
        details before drafting outreach.
      </p>
      <label>
        Upload résumé · PDF or TXT
        <input
          type="file"
          accept=".pdf,.txt"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            setMsg("Extracting…");
            try {
              const resume = await (
                await import("./nextstep/pdf")
              ).readResume(file);
              if (!resume.trim()) throw Error("Empty résumé");
              set((old) => ({ ...old, resume, file: file.name }));
              setMsg("");
            } catch {
              setMsg(
                "Choose a readable PDF or TXT up to 10 MB, or paste text below.",
              );
            }
          }}
        />
      </label>
      {msg || v.file}
      {v.file && (
        <button
          type="button"
          onClick={() => {
            const words = new Set(v.resume.toLowerCase().match(/[a-z0-9]+/g));
            const found = [
              ...new Set(people.flatMap((p) => p.skills.split(" "))),
            ].filter((skill) => words.has(skill.toLowerCase()));
            if (found.length) set({ ...v, skills: found.join(", ") });
            setMsg(
              found.length
                ? "Skills updated. Review before saving."
                : "No matching skills found. Enter them below.",
            );
          }}
        >
          Extract skills from résumé
        </button>
      )}
      {(["name", "interests", "skills", "goals", "resume"] as const).map(
        (k, i) => (
          <label key={k}>
            {
              [
                "Name",
                "Academic interests",
                "Skills",
                "Career goals",
                "Résumé text",
              ][i]
            }
            <textarea
              rows={k === "resume" ? 5 : 2}
              maxLength={k === "resume" ? 16000 : 400}
              value={v[k]}
              required={k === "name"}
              onChange={(e) => set({ ...v, [k]: e.target.value })}
            />
          </label>
        ),
      )}
      <button className="dark" disabled={msg === "Extracting…"}>
        Save and update matches
      </button>
    </form>
  );
}
export function CenterWorkspace({
  center: c,
}: {
  center: number;
  featured?: string[][];
}) {
  const params = new URLSearchParams(location.search),
    item = Number(params.get("item") ?? location.hash.split("item-")[1]),
    out = c === 3;
  const [d, set] = useState(read),
    [tab, T] = useState(
      c === 2 && item >= 0 && item < 3
        ? item
        : Number(params.get("action")) || 0,
    ),
    [view, V] = useState(
      ["analytics", "settings"].includes(params.get("view") || "")
        ? params.get("view")!
        : out && people[item + 6]
          ? "person"
          : "",
    ),
    [id, I] = useState(
      (out ? 6 : 0) + (Number.isInteger(item) && item >= 0 ? item : 0),
    ),
    [q, Q] = useState(""),
    [filters, F] = useState<Filters>({}),
    [sort, S] = useState("Best match"),
    [mentor, M] = useState(params.has("mentor"));
  const profile = d.profile,
    close = () => V(""),
    open = (s: string, i = 0) => {
      I(i);
      V(s);
    };
  function update(p: Partial<typeof d>) {
    const next = { ...d, ...p };
    localStorage.setItem(key, JSON.stringify(next));
    set(next);
  }
  useEffect(() => {
    document.title = titles[c] + " · Atria";
    localStorage.setItem(key, JSON.stringify(d));
    const sync = () => set(read());
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  const status = (i: number, value: string, note?: string) =>
    update({
      status: { ...d.status, [i]: value },
      notes: note ? { ...d.notes, [i]: note } : d.notes,
    });
  const accepted = people.filter((p) => d.status[p.id] === "Accepted");
  const reviews = (i: number) =>
    d.meetings.filter((m) => m.host === i && m.stars);
  function rating(i: number) {
    const rows = reviews(i);
    return rows.length
      ? (rows.reduce((n, m) => n + m.stars!, 0) / rows.length).toFixed(1)
      : "New";
  }
  const group = people.slice(out ? 6 : 0, out ? 12 : 6);
  const ranked = group.map((p) => ({ ...p, ...match(p, profile) }));
  const options = ranked.map((p) => facets(p, out, d.saved));
  const candidates = ranked.filter(
    (p) =>
      (!tab ||
        (c === 0 && tab === 1 ? !!d.status[p.id] : d.saved.includes(p.id))) &&
      [p.name, p.org, p.field, p.skills, p.topic]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  const rows = candidates
    .filter((p) => fits(facets(p, out, d.saved), filters))
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : sort === "Rating"
          ? (+rating(b.id) || 0) - (+rating(a.id) || 0)
          : metrics.includes(sort)
            ? b.parts[metrics.indexOf(sort)] - a.parts[metrics.indexOf(sort)]
            : b.total - a.total,
    );
  function actions(p: Person) {
    const i = p.id,
      state = d.status[i],
      event = contests.findIndex((x) => x.host === i);

    if (state === "Accepted")
      return (
        <p>
          Accepted · Return to Atria and enter Conference Center to schedule a
          meeting.
        </p>
      );
    if (state === "Invited" || (state === "Pending" && mentor))
      return (
        <div className="flex">
          <button className="dark" onClick={() => status(i, "Accepted")}>
            Accept
          </button>
          <button onClick={() => status(i, "Declined")}>Decline</button>
        </div>
      );
    if (state === "Pending")
      return <button onClick={() => status(i, "")}>Pending · Withdraw</button>;
    if (event >= 0)
      return (
        <p>
          <Trophy /> {contests[event].title} · Enter Competition Center from
          Atria to register.
        </p>
      );
    return (
      <button className="dark" onClick={() => open("request", i)}>
        Request mentorship <ArrowUpRight />
      </button>
    );
  }
  const person = people[id] || people[0],
    contest = contests[id],
    entry = d.entries[id];
  function editEntry(p: Entry, invite = false) {
    update({
      entries: { ...d.entries, [id]: { ...entry, ...p } },
      ...(invite ? { status: { ...d.status, [contest.host]: "Invited" } } : {}),
    });
  }
  const due = (days: number) => new Date(d.start + days * 86400000);
  const meeting = d.meetings.find((m) => m.id === id);
  function editMeeting(p: Partial<Meeting>) {
    update({
      meetings: d.meetings.map((m) => (m.id === id ? { ...m, ...p } : m)),
    });
  }
  const count = Object.values(d.entries);
  const detail =
    ((c === 0 && id < 6) || (c === 1 && !!contest)) &&
    Number.isInteger(item) &&
    item >= 0;
  useEffect(() => {
    if (detail)
      document.title = (c === 0 ? person.name : contest.title) + " · Atria";
  }, [detail, c, person, contest]);
  const activeFilters = Object.values(filters).flat();
  const info = match(person, profile);
  const save = (i: number) => (
    <button
      className="save"
      aria-label={"Save " + people[i].name}
      aria-pressed={d.saved.includes(i)}
      onClick={() =>
        update({
          saved: d.saved.includes(i)
            ? d.saved.filter((n) => n !== i)
            : [...d.saved, i],
        })
      }
    >
      <Bookmark fill={d.saved.includes(i) ? "currentColor" : "none"} />
    </button>
  );
  return (
    <div className={"atria center" + c}>
      <div className="wrap">
        <a className="back" href="/dashboard">
          <ArrowLeft /> Go back to Atria
        </a>
        {detail ? (
          c === 0 ? (
            <div className="feature">
              <div className="cover">
                <img src={"/mentor" + id + ".jpg"} alt={person.name} />
                {save(id)}
              </div>
              <div className="story">
                <small>
                  {person.field} / {person.org}
                </small>
                <h1>{person.name}</h1>
                <div className="flex">
                  <span>{person.mode}</span> ·{" "}
                  {facets(ranked[id], false, d.saved).Availability} · ★{" "}
                  {rating(id)}
                </div>
                <p>
                  {person.bio} I work with students exploring {person.topic}.
                  Bring a project or a question, and we’ll map out a practical
                  next step.
                </p>
                <div className="flex">
                  {person.skills.split(" ").map((x) => (
                    <span className="tag" key={x}>
                      {x}
                    </span>
                  ))}
                </div>
                <div className="panel">
                  <h2>{info.total}% overall match</h2>
                  {metrics.map((m, i) => (
                    <div key={m} className="measure">
                      {m}
                      <meter min="0" max="100" value={info.parts[i]} />
                      {info.parts[i]}%
                    </div>
                  ))}
                  <small>Each category contributes equally.</small>
                  {d.notes[id] && d.status[id] && (
                    <p>
                      {profile.name} · {d.notes[id]}
                    </p>
                  )}
                  {actions(person)}
                </div>
                <h2>Professional experience</h2>
                <p>
                  {person.org} · 2022 — Present
                  <br />
                  {person.bio}
                </p>
                <p>
                  Student project adviser · 2020 — 2022
                  <br />
                  Coached first-time teams in {person.field.toLowerCase()} from
                  proposal to final presentation.
                </p>
                <h2>Reviews ({reviews(id).length})</h2>
                {reviews(id).map((m) => (
                  <p key={m.id}>
                    {"★".repeat(m.stars!)} {m.review}
                  </p>
                ))}
                {!reviews(id).length && "No session reviews yet."}
              </div>
            </div>
          ) : (
            <div className="eventPage">
              <Poster index={id} />
              <div className="story">
                <small>
                  {contest.type} / {people[contest.host].name}
                </small>
                <h1>{contest.title}</h1>
                <p>{briefs[id][0]}</p>
                <h2>Submission requirements</h2>
                <p>
                  Open to high school and college students.{" "}
                  {id === 1
                    ? "Enter solo or with up to three teammates."
                    : "Individual entries only."}{" "}
                  Submit original work and credit any external material.
                </p>
                <ul>
                  <li>{briefs[id][1]}</li>
                  <li>{briefs[id][2]}</li>
                  <li>
                    A short description of your contribution and what you’d
                    improve.
                  </li>
                </ul>
                <h2>How to submit</h2>
                <ol>
                  <li>Register on this page before the deadline.</li>
                  <li>
                    Place your files in a shared folder or repository. Check
                    that reviewers can open the link without signing in.
                  </li>
                  <li>
                    Paste the HTTPS link and project description in the entry
                    form. Select Submit project once you’re ready. Only one
                    entry is allowed.
                  </li>
                </ol>
                <h2>Judging and mentorship</h2>
                <p>
                  {briefs[id][3]} (50%), originality (30%) and clarity (20%).{" "}
                  {people[contest.host].name} will invite one student to four
                  weekly mentoring sessions. Check Requests in Mentorship Hall
                  within seven days of the deadline.
                </p>
              </div>
              <div className="panel entry">
                <h2>Your entry</h2>
                <small>Deadline · Local time</small>
                <b>{due(contest.days).toLocaleString()}</b>
                <p>{entry?.selected ? 0 : 1} mentorship spot available</p>
                {entry?.url && (
                  <>
                    <p>
                      {profile.name} · {entry.description}
                    </p>
                    <a href={entry.url} target="_blank" rel="noreferrer">
                      {entry.url}
                    </a>
                  </>
                )}
                {entry?.score !== undefined && (
                  <p>
                    Evaluation · {entry.score}/100 · {entry.feedback}
                  </p>
                )}
                {entry?.selected ? (
                  <p>
                    Selected · Respond in Requests in Mentorship Hall via Atria.
                  </p>
                ) : mentor ? (
                  entry?.url ? (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const f = new FormData(e.currentTarget);
                        editEntry({
                          score: Number(f.get("score")),
                          feedback: String(f.get("feedback")),
                        });
                      }}
                    >
                      <label>
                        Score out of 100
                        <input
                          name="score"
                          type="number"
                          min="0"
                          max="100"
                          required
                        />
                      </label>
                      <label>
                        Feedback
                        <textarea name="feedback" required />
                      </label>
                      <button>Save evaluation</button>
                      {entry.score !== undefined && (
                        <button
                          type="button"
                          className="dark"
                          onClick={() => editEntry({ selected: true }, true)}
                        >
                          Select and invite mentee
                        </button>
                      )}
                    </form>
                  ) : (
                    "No submissions yet."
                  )
                ) : due(contest.days) < new Date() ? (
                  "Closed"
                ) : !entry ? (
                  <button className="dark" onClick={() => editEntry({})}>
                    Register
                  </button>
                ) : !entry.url ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      editEntry({
                        url: String(f.get("url")),
                        description: String(f.get("description")),
                      });
                    }}
                  >
                    <b>Registered</b>
                    <label>
                      Project URL
                      <input
                        type="url"
                        pattern="https://.+"
                        placeholder="https://"
                        name="url"
                        required
                      />
                    </label>
                    <label>
                      Project description
                      <textarea name="description" required />
                    </label>
                    <button className="dark">Submit project</button>
                  </form>
                ) : (
                  "Project submitted"
                )}
                <button onClick={() => M(!mentor)}>
                  {mentor ? "Student view" : "Mentor view"}
                </button>
              </div>
            </div>
          )
        ) : (
          <>
            <div className="heading">
              <h1>{titles[c]}</h1>
              <div className="utility flex">
                {" "}
                <button
                  title="Analytics"
                  aria-label="Analytics"
                  onClick={() => V("analytics")}
                >
                  <ChartNoAxesCombined />
                </button>
                <button
                  title="Matching settings"
                  aria-label="Settings"
                  onClick={() => V("settings")}
                >
                  <Settings2 />
                </button>
              </div>
            </div>
            {c === 2 && (
              <div className="calendar">
                <CalendarDays />
                <div>
                  <b>Google Calendar sync</b>
                  <small>
                    {d.calendar
                      ? "Sync simulated · No account connected"
                      : "Preview only · No account connected"}
                  </small>
                </div>
                <button
                  className={d.calendar ? "" : "dark"}
                  onClick={() => update({ calendar: !d.calendar })}
                >
                  {d.calendar ? "Disconnect" : "Sync calendar"}
                </button>
              </div>
            )}
            <div className="tools flex">
              <div className="tabs flex">
                {labels[c].map((x, i) => (
                  <button
                    key={x}
                    aria-pressed={tab === i}
                    className={tab === i ? "on" : ""}
                    onClick={() => {
                      T(i);
                      Q("");
                      F({});
                      M(false);
                    }}
                  >
                    {x}
                    {c === 2 && i === 3 && d.invitation === "Pending"
                      ? " (1)"
                      : ""}
                  </button>
                ))}
              </div>
              {c !== 2 && !(out && tab === 2) && (
                <label className="find">
                  <Search />
                  <input
                    aria-label="Search"
                    placeholder={
                      out
                        ? "Professor, topic, university"
                        : c === 1
                          ? "Search challenges"
                          : "Search mentors, skills…"
                    }
                    value={q}
                    onChange={(e) => Q(e.target.value)}
                  />
                </label>
              )}
              {(c === 0 || (out && tab !== 2)) && (
                <>
                  <button onClick={() => V("filters")}>
                    <SlidersHorizontal />
                    Filters {activeFilters.length || ""}
                  </button>
                  <select
                    aria-label="Sort"
                    value={sort}
                    onChange={(e) => S(e.target.value)}
                  >
                    {[
                      "Best match",
                      ...metrics,
                      "Name",
                      ...(out ? [] : ["Rating"]),
                    ].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </>
              )}
              {(c === 1 || (c === 0 && tab === 1)) && (
                <button onClick={() => M(!mentor)}>
                  {mentor ? "Student view" : "Mentor view"}
                </button>
              )}
            </div>
            {(c === 0 || (out && tab !== 2)) && (
              <>
                {!!activeFilters.length && (
                  <div className="flex chips">
                    {activeFilters.join(" · ")}
                    <button onClick={() => F({})}>
                      Clear all <X />
                    </button>
                  </div>
                )}
                <div className={out ? "research" : "people"}>
                  {rows.map((p) => {
                    const event = contests.find((x) => x.host === p.id);
                    return out ? (
                      <div className="faculty" key={p.id}>
                        <Avatar p={p} />
                        <div>
                          <h2>{p.name}</h2>
                          {p.org} · {p.mode}
                        </div>
                        <div>
                          <small>{p.field}</small>
                          <b>{p.topic}</b>
                          <small>{p.skills.split(" ").join(" · ")}</small>
                        </div>
                        <div>
                          <b>{p.total}% match</b>
                          <div className="gauge">
                            <div style={{ width: p.total + "%" }} />
                          </div>
                        </div>
                        {save(p.id)}
                        <button
                          className="dark"
                          onClick={() => open("person", p.id)}
                        >
                          Reach out <Mail />
                        </button>
                      </div>
                    ) : (
                      <div className="card" key={p.id}>
                        <a
                          href={
                            path(c) +
                            "?item=" +
                            p.id +
                            (mentor ? "&mentor" : "")
                          }
                          target="_blank"
                          rel="noopener"
                        >
                          <div className="identity">
                            <Avatar p={p} />
                            <div>
                              <h2>{p.name}</h2>
                              <p>{p.field}</p>
                              <small>{p.org}</small>
                            </div>
                          </div>
                          <div className="availability">
                            <Clock3 />
                            {facets(p, false, d.saved).Availability} · {p.mode}
                            {reviews(p.id).length > 0 && (
                              <b>★ {rating(p.id)}</b>
                            )}
                          </div>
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
                          <div className="cardfoot">
                            <div>
                              {d.status[p.id] ||
                                (event
                                  ? "Competition-based"
                                  : "Direct mentorship")}
                              {event ? (
                                <small>
                                  {event.title} ·{" "}
                                  {due(event.days).toLocaleDateString()}
                                </small>
                              ) : (
                                p.popular && <small>Highly requested</small>
                              )}
                            </div>
                            <strong>
                              View profile <ArrowUpRight />
                            </strong>
                          </div>
                        </a>
                        {save(p.id)}
                        {tab === 1 &&
                          (mentor || d.status[p.id] === "Invited") &&
                          actions(p)}
                      </div>
                    );
                  })}
                </div>
                {!rows.length && (
                  <p className="blank">
                    No results here. Try another tab or clear your search and
                    filters.
                  </p>
                )}
                {!out && (
                  <p className="refer">
                    Looking for a research opportunity? Return to Atria and
                    enter Outreach Hall.
                  </p>
                )}
              </>
            )}
            {out && tab === 2 && (
              <div className="pane glass">
                <h2>Atria outbox · preview</h2>
                {d.outbox.map((m, i) => (
                  <details key={i}>
                    <summary>{m.split("\n")[0]}</summary>
                    <p>{m}</p>
                  </details>
                ))}
                {!d.outbox.length && "No drafts queued."}
              </div>
            )}
            {c === 1 && (
              <div className="events">
                {contests.map((x, i) => {
                  const a = d.entries[i];
                  if (
                    (tab === 1 && x.type !== "Hackathon") ||
                    (tab === 2 && !a) ||
                    ![x.type, x.title, people[x.host].name, x.brief]
                      .join(" ")
                      .toLowerCase()
                      .includes(q.toLowerCase())
                  )
                    return null;
                  return (
                    <a
                      target="_blank"
                      rel="noopener"
                      key={i}
                      href={path(c) + "?item=" + i + (mentor ? "&mentor" : "")}
                      className="event"
                    >
                      <Poster index={i} />
                      <div>
                        <small>
                          {x.type} · {people[x.host].name}
                        </small>
                        <h2>{x.title}</h2>
                        <p>{x.brief}</p>
                      </div>
                      <div>
                        <b>Due {due(x.days).toLocaleDateString()}</b>
                        <p>
                          {a?.selected
                            ? "Selected"
                            : a?.url
                              ? "Submitted"
                              : a
                                ? "Registered"
                                : "1 mentorship spot"}
                        </p>
                        <span className="dark">
                          {mentor ? "Evaluate entries" : "View competition"}{" "}
                          <ArrowUpRight />
                        </span>
                      </div>
                    </a>
                  );
                })}
                <p className="empty">No competitions here yet.</p>
              </div>
            )}
            {c === 2 && (
              <div className="week">
                {Array.from({ length: 7 }, (_, i) => {
                  const day = new Date();
                  day.setDate(day.getDate() + i);
                  return (
                    <div key={i} className={i === 0 ? "today" : ""}>
                      <small>
                        {day.toLocaleDateString("en", { weekday: "short" })}
                      </small>
                      <h2>{day.getDate()}</h2>
                      {d.meetings
                        .filter(
                          (m) =>
                            !m.done &&
                            new Date(m.time).toDateString() ===
                              day.toDateString(),
                        )
                        .map((m) => (
                          <small key={m.id}>
                            {new Date(m.time).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                            })}{" "}
                            · {people[m.host].name}
                          </small>
                        ))}
                    </div>
                  );
                })}
              </div>
            )}
            {c === 2 && tab === 3 && (
              <div className="grid">
                <div className="pane">
                  <h2>Meeting request</h2>
                  <b>Rina Shah · Career planning</b>
                  <p>{new Date(d.inviteTime).toLocaleString()} · 30 min</p>
                  {d.invitation === "Pending" ? (
                    <div className="flex">
                      <button
                        className="dark"
                        onClick={() => {
                          if (
                            +new Date(d.inviteTime) < Date.now() ||
                            d.meetings.some(
                              (m) =>
                                !m.done &&
                                Math.abs(
                                  +new Date(m.time) - +new Date(d.inviteTime),
                                ) < 1800000,
                            )
                          )
                            return alert(
                              "This time is unavailable. Schedule another meeting.",
                            );
                          update({
                            invitation: "Accepted",
                            meetings: [
                              ...d.meetings,
                              {
                                host: 5,
                                id: Date.now(),
                                time: d.inviteTime,
                                topic: "Career planning",
                                chat: [],
                              },
                            ],
                          });
                          T(0);
                        }}
                      >
                        Accept
                      </button>
                      <button
                        onClick={() => update({ invitation: "Declined" })}
                      >
                        Decline
                      </button>
                    </div>
                  ) : (
                    d.invitation
                  )}
                </div>
                {people
                  .slice(0, 6)
                  .filter((p) =>
                    ["Pending", "Invited"].includes(d.status[p.id]),
                  )
                  .map((p) => (
                    <div className="pane" key={p.id}>
                      <h2>{p.name}</h2>Mentorship · {d.status[p.id]}
                      {actions(p)}
                    </div>
                  ))}
              </div>
            )}
            {c === 2 &&
              tab !== 3 &&
              (tab === 1 ? (
                <form
                  className="pane glass narrow"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const form = new FormData(e.currentTarget),
                      time = String(form.get("time"));
                    if (
                      +new Date(time) <= Date.now() ||
                      d.meetings.some(
                        (m) =>
                          !m.done &&
                          Math.abs(+new Date(m.time) - +new Date(time)) <
                            1800000,
                      )
                    )
                      return alert(
                        "Choose a future time without another meeting.",
                      );
                    update({
                      meetings: [
                        {
                          id: Date.now(),
                          host: Number(form.get("host")),
                          time,
                          topic: String(form.get("topic")),
                          chat: [],
                        },
                        ...d.meetings,
                      ],
                    });
                    T(0);
                  }}
                >
                  <h2>Schedule a meeting</h2>
                  <label>
                    Accepted mentor
                    <select
                      name="host"
                      defaultValue={params.get("host") || accepted[0]?.id}
                    >
                      {accepted.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Agenda
                    <input name="topic" required maxLength={150} />
                  </label>
                  <label>
                    Local time · 30 minutes
                    <input name="time" type="datetime-local" required />
                  </label>
                  <button className="dark" disabled={!accepted.length}>
                    Schedule meeting
                  </button>
                </form>
              ) : (
                <div className="grid">
                  {d.meetings
                    .filter((m) => !!m.done === (tab === 2))
                    .map((m) => {
                      const p = people[m.host],
                        date = new Date(m.time),
                        stamp = (t: number) =>
                          new Date(t)
                            .toISOString()
                            .replace(/[-:]/g, "")
                            .split(".")[0] + "Z";
                      return (
                        <div className="pane glass" key={m.id}>
                          <div className="flex">
                            <Avatar p={p} />
                            {p.name}
                          </div>
                          <h2>{m.topic}</h2>
                          {date.toLocaleString()}
                          {d.calendar && !m.done && (
                            <small>
                              Calendar sync simulated · Add the event below to
                              save it in Google Calendar.
                            </small>
                          )}
                          {m.done ? (
                            <>
                              <details>
                                <summary>Session notes</summary>
                                {m.transcript ? (
                                  <>
                                    <p>{m.transcript}</p>
                                    <b>Summary · preview</b>
                                    <p>
                                      You discussed {m.topic} with {p.name}.
                                    </p>
                                    <b>Action item</b>
                                    <p>
                                      Send {p.name} a progress update on{" "}
                                      {m.topic}.
                                    </p>
                                  </>
                                ) : (
                                  "Transcription was off."
                                )}
                              </details>
                              {m.review ? (
                                <p>
                                  ★ {m.stars} · {m.review}
                                </p>
                              ) : (
                                <button onClick={() => open("review", m.id)}>
                                  Review session
                                </button>
                              )}
                            </>
                          ) : (
                            <>
                              <a
                                target="_blank"
                                rel="noreferrer"
                                href={
                                  "https://calendar.google.com/calendar/render?" +
                                  new URLSearchParams({
                                    action: "TEMPLATE",
                                    text: m.topic + " · " + p.name,
                                    dates:
                                      stamp(+date) +
                                      "/" +
                                      stamp(+date + 1800000),
                                    details: location.origin + path(2),
                                  })
                                }
                              >
                                Add to Google Calendar ↗
                              </a>
                              <button
                                className="dark"
                                onClick={() => open("call", m.id)}
                              >
                                Join call <Video />
                              </button>
                            </>
                          )}
                        </div>
                      );
                    })}
                  <div className="empty pane glass">
                    {tab === 0 ? (
                      <>
                        <h2>No meetings scheduled</h2>
                        <button className="dark" onClick={() => T(1)}>
                          Schedule a meeting
                        </button>
                      </>
                    ) : (
                      "No completed sessions."
                    )}
                  </div>
                </div>
              ))}
          </>
        )}
        <p className="fine">
          Atria preview · Sample directory · Changes saved on this device
        </p>
        {view && (
          <Modal key={view} close={close}>
            {view === "filters" && (
              <FiltersPanel
                all={options}
                candidates={candidates.map((p) => facets(p, out, d.saved))}
                value={filters}
                apply={(v) => {
                  F(v);
                  close();
                }}
              />
            )}
            {view === "settings" && (
              <Settings
                profile={profile}
                save={(profile) => {
                  update({ profile });
                  close();
                }}
              />
            )}
            {view === "analytics" && (
              <>
                <h2>Activity analytics</h2>
                <b>Average match across {out ? "professors" : "mentors"}</b>
                <div className="metrics">
                  {metrics.map((label, i) => {
                    const average = Math.round(
                      group.reduce(
                        (sum, p) => sum + match(p, profile).parts[i],
                        0,
                      ) / group.length,
                    );
                    return (
                      <div key={label}>
                        <div className="flex">
                          {label}
                          <b>{average}%</b>
                        </div>
                        <div className="track">
                          <div style={{ width: average + "%" }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
                {Object.entries({
                  "Saved profiles": d.saved.length,
                  "Accepted mentors": accepted.length,
                  "Pending requests": Object.values(d.status).filter(
                    (x) => x === "Pending",
                  ).length,
                  Registrations: count.length,
                  Submissions: count.filter((x) => x.url).length,
                  "Completed meetings": d.meetings.filter((m) => m.done).length,
                  "Outreach drafts": d.outbox.length,
                }).map(([k, v]) => (
                  <div className="stat flex" key={k}>
                    {k}
                    <b>{v}</b>
                  </div>
                ))}
                <button onClick={() => V("settings")}>
                  Edit matching settings
                </button>
              </>
            )}
            {view === "person" && (
              <>
                <Avatar p={person} />
                <h2>{person.name}</h2>
                {person.org} · {person.mode}
                <p>{person.bio}</p>
                <b>
                  {person.field} · {person.skills}
                </b>
                <p>
                  Overall match {match(person, profile).total}% · Equal weight
                  for résumé evidence, professor expertise, research topic and
                  career goals.
                </p>
                <Composer
                  person={person}
                  profile={profile}
                  queue={(m) => {
                    update({ outbox: [m, ...d.outbox] });
                    T(2);
                    close();
                  }}
                />
              </>
            )}
            {view === "request" && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  status(
                    id,
                    "Pending",
                    String(new FormData(e.currentTarget).get("note")),
                  );
                  close();
                  T(1);
                  F({});
                  Q("");
                }}
              >
                <h2>Request mentorship</h2>To {person.name}
                <label>
                  What would you like help with?
                  <textarea
                    name="note"
                    required
                    defaultValue={"I’d like guidance on " + profile.goals + "."}
                  />
                </label>
                <button className="dark">Send request</button>
              </form>
            )}
            {view === "call" && meeting && (
              <Room
                m={meeting}
                edit={editMeeting}
                finish={() => {
                  T(2);
                  V("review");
                }}
              />
            )}
            {view === "review" && meeting && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  editMeeting({
                    review: String(f.get("review")),
                    stars: Number(f.get("stars")),
                  });
                  close();
                }}
              >
                <h2>Review {people[meeting.host].name}</h2>
                <label>
                  Rating
                  <select name="stars">
                    {[5, 4, 3, 2, 1].map((n) => (
                      <option key={n} value={n}>
                        {"★".repeat(n)}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Public review
                  <textarea name="review" required />
                </label>
                <button className="dark">Post review</button>
              </form>
            )}
          </Modal>
        )}
      </div>
    </div>
  );
}
function Composer({
  person: p,
  profile: s,
  queue,
}: {
  person: Person;
  profile: typeof sample;
  queue: (m: string) => void;
}) {
  const result = match(p, s);
  const [subject, B] = useState("Research opportunities in " + p.topic),
    [to, A] = useState(p.name.split(" ").pop() + "@example.org"),
    [body, C] = useState(
      "Dear Professor " +
        p.name.split(" ").pop() +
        ",\n\nI’m " +
        s.name +
        ", a student interested in " +
        s.interests +
        ". Your research on " +
        p.topic +
        " caught my attention. " +
        s.resume.split(/[.\n]/)[0].slice(0, 200) +
        ". Could we discuss how my experience with " +
        s.skills +
        " could support your work?\n\nThank you,\n" +
        s.name,
    );
  const footer =
    "Atria · " +
    s.name +
    " · " +
    s.skills +
    "\nOverall " +
    result.total +
    "% · " +
    metrics.map((k, i) => k + " " + result.parts[i] + "%").join(" · ");
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        queue(to + " · " + subject + "\n" + body + "\n\n" + footer);
      }}
    >
      <b>Personalized draft · template preview</b>
      <label>
        Recipient · replace sample address
        <input
          type="email"
          value={to}
          required
          onChange={(e) => A(e.target.value)}
        />
      </label>
      <label>
        Subject
        <input required value={subject} onChange={(e) => B(e.target.value)} />
      </label>
      <label>
        Message
        <textarea
          required
          rows={8}
          value={body}
          onChange={(e) => C(e.target.value)}
        />
      </label>
      <a
        className="dark"
        href={
          "mailto:" +
          encodeURIComponent(to).replace("%40", "@") +
          "?subject=" +
          encodeURIComponent(subject) +
          "&body=" +
          encodeURIComponent(body)
        }
      >
        Open personal email ↗
      </a>
      <small>Atria footer · {footer}</small>
      <button>Send via Atria · simulate</button>
    </form>
  );
}
function Room({
  m,
  edit,
  finish,
}: {
  m: Meeting;
  edit: (p: Partial<Meeting>) => void;
  finish: () => void;
}) {
  const [consent, C] = useState(false),
    [camera, K] = useState(false),
    [mic, U] = useState(false),
    video = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (!camera && !mic) return;
    let stream: MediaStream | undefined,
      active = true;
    navigator.mediaDevices
      .getUserMedia({ video: camera, audio: mic })
      .then((s) => {
        if (!active) {
          s.getTracks().forEach((t) => t.stop());
          return;
        }
        stream = s;
        video.current!.srcObject = s;
      })
      .catch(() => {
        if (active) {
          K(false);
          U(false);
          alert("Device unavailable. You can still use chat.");
        }
      });
    return () => {
      active = false;
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [camera, mic]);
  return (
    <>
      <h2>{m.topic}</h2>
      <div className="stage">
        <Avatar p={people[m.host]} />
        {people[m.host].name}
        <video ref={video} muted playsInline autoPlay hidden={!camera} />
      </div>
      Local call preview · No media transmitted
      <div className="flex">
        <button onClick={() => K(!camera)}>
          Camera {camera ? "on" : "off"}
        </button>
        <button onClick={() => U(!mic)}>Mic {mic ? "on" : "off"}</button>
      </div>
      <label>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => C(e.target.checked)}
        />{" "}
        Everyone consents to a simulated transcript and notes
      </label>
      {consent && (
        <p>
          Transcript preview · Mentor: Let’s discuss {m.topic} and agree on a
          follow-up.
        </p>
      )}
      {m.chat.map((v, i) => (
        <p key={i}>You · {v}</p>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          edit({
            chat: [
              ...m.chat,
              String(new FormData(e.currentTarget).get("chat")),
            ],
          });
          e.currentTarget.reset();
        }}
      >
        <label>
          Meeting chat
          <input name="chat" required />
        </label>
        <button>Send message</button>
      </form>
      <button
        className="dark"
        onClick={() => {
          edit({
            done: true,
            transcript: consent
              ? "Mentor: Let’s discuss " +
                m.topic +
                " and agree on a follow-up."
              : undefined,
          });
          finish();
        }}
      >
        End session
      </button>
    </>
  );
}
