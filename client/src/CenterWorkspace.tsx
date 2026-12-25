import { Glass } from "./Glass";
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
  Users,
  Video,
  GraduationCap,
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
  ["Meetings", "Schedule", "History"],
  ["Professors", "Saved", "Outbox"],
];
function Avatar({ p }: { p: Person }) {
  return (
    <span
      className="portrait"
      style={
        p.face === undefined
          ? {}
          : {
              backgroundImage: "url(/faces.jpg)",
              backgroundPosition:
                (p.face % 2) * 100 + "% " + Math.floor(p.face / 2) * 100 + "%",
            }
      }
    >
      {p.face === undefined &&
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
    item = Number(location.hash.split("item-")[1]),
    out = c === 3;
  const [d, set] = useState(read),
    [tab, T] = useState(
      c === 2 && item >= 0 && item < 3
        ? item
        : Number(params.get("action")) || 0,
    ),
    [view, V] = useState(
      params.get("view") ||
        ((c === 0 || out) && item >= 0 && item < 6
          ? "person"
          : c === 1 && contests[item]
            ? "contest"
            : ""),
    ),
    [id, I] = useState((out ? 6 : 0) + (item || 0)),
    [q, Q] = useState(""),
    [filter, F] = useState("All"),
    [sort, S] = useState("Best match"),
    [mentor, M] = useState(false);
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
  const rows = group
    .map((p) => ({ ...p, ...match(p, profile) }))
    .filter(
      (p) =>
        (!tab ||
          (c === 0 && tab === 1 ? !!d.status[p.id] : d.saved.includes(p.id))) &&
        [p.name, p.org, p.field, p.skills, p.topic]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()) &&
        [
          "All",
          p.mode,
          p.field,
          p.popular ? "Highly requested" : "",
          contests.some((x) => x.host === p.id) ? "Competition" : "Direct",
        ].includes(filter),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : sort === "Rating"
          ? (+rating(b.id) || 0) - (+rating(a.id) || 0)
          : b.total - a.total,
    );
  function actions(p: Person) {
    const i = p.id,
      state = d.status[i],
      event = contests.findIndex((x) => x.host === i);
    if (out)
      return (
        <button className="dark" onClick={() => open("person", i)}>
          Compose email <Mail />
        </button>
      );
    if (state === "Accepted")
      return (
        <a className="dark" href={path(2) + "?action=1&host=" + i}>
          Schedule meeting <ArrowUpRight />
        </a>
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
        <a className="dark" href={path(1) + "#item-" + event}>
          <Trophy />
          {contests[event].title}
          <ArrowUpRight />
        </a>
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
  return (
    <div className="atria">
      <div className="wrap">
        <div className="top flex">
          <a href="/dashboard" className="brand">
            <ArrowLeft /> Atria
          </a>
          <Glass className="switch flex">
            {[Users, Trophy, Video, GraduationCap].map((Icon, i) => (
              <a
                key={i}
                title={titles[i]}
                aria-label={titles[i]}
                className={i === c ? "on" : ""}
                href={path(i)}
              >
                <Icon />
                <span>{titles[i]}</span>
              </a>
            ))}
          </Glass>
          <div className="flex">
            <button
              className="glass"
              aria-label="Analytics"
              title="Analytics"
              onClick={() => open("analytics")}
            >
              <ChartNoAxesCombined />
            </button>
            <button
              className="glass"
              aria-label="Settings"
              title="Settings"
              onClick={() => open("settings")}
            >
              <Settings2 />
            </button>
          </div>
        </div>
        <div className="intro">
          <h1>{titles[c]}</h1>
          <p>
            {
              [
                "Find a mentor who shares your interests.",
                "Compete for a place on a mentor’s team.",
                "Make time for your next conversation.",
                "Explore research and introduce yourself to professors.",
              ][c]
            }
          </p>
        </div>
        <Glass className="bar flex">
          <div className="flex">
            {labels[c].map((name, i) => (
              <button
                key={i}
                className={tab === i ? "on" : ""}
                onClick={() => {
                  T(i);
                  Q("");
                  F("All");
                }}
              >
                {name}
              </button>
            ))}
          </div>
          {c !== 2 && !(out && tab === 2) && (
            <label className="find">
              <Search />
              <input
                placeholder={
                  out
                    ? "Search professors or research"
                    : c === 1
                      ? "Search competitions"
                      : "Search mentors or skills"
                }
                value={q}
                onChange={(e) => Q(e.target.value)}
              />
            </label>
          )}
          {(c === 0 || (out && tab !== 2)) && (
            <>
              <select
                aria-label="Filter"
                value={filter}
                onChange={(e) => F(e.target.value)}
              >
                {[
                  "All",
                  "Remote",
                  "Hybrid",
                  "In person",
                  ...(out ? [] : ["Highly requested", "Direct", "Competition"]),
                  ...group.map((p) => p.field),
                ].map((f) => (
                  <option key={f} value={f}>
                    {f === "All" ? "All filters" : f}
                  </option>
                ))}
              </select>
              <select
                aria-label="Sort"
                value={sort}
                onChange={(e) => S(e.target.value)}
              >
                <option>Best match</option>
                <option>Name</option>
                {!out && <option>Rating</option>}
              </select>
            </>
          )}
          {((c === 0 && tab === 1) || c === 1) && (
            <button onClick={() => M(!mentor)}>
              {mentor ? "Student view" : "Mentor view"}
            </button>
          )}
        </Glass>
        {(c === 0 || (out && tab !== 2)) && (
          <>
            <div className="grid">
              {rows.map((p) => {
                const saved = d.saved.includes(p.id),
                  event = contests.find((x) => x.host === p.id);
                return (
                  <div
                    className="pane glass directory"
                    key={p.id}
                    onClick={(e) => {
                      if (!(e.target as Element).closest("button,a"))
                        open("person", p.id);
                    }}
                  >
                    <div className="flex">
                      <Avatar p={p} />
                      <div
                        className="ring"
                        aria-label={p.total + "% overall match"}
                        style={{
                          background:
                            "conic-gradient(#087761 " +
                            p.total +
                            "%,#172f4315 0)",
                        }}
                      >
                        <b>
                          {p.total}%<small>match</small>
                        </b>
                      </div>
                      <button
                        className="save"
                        aria-label={"Save " + p.name}
                        aria-pressed={saved}
                        onClick={() =>
                          update({
                            saved: saved
                              ? d.saved.filter((n) => n !== p.id)
                              : [...d.saved, p.id],
                          })
                        }
                      >
                        <Bookmark fill={saved ? "currentColor" : "none"} />
                      </button>
                    </div>
                    <h2>
                      <button
                        className="title"
                        onClick={() => open("person", p.id)}
                      >
                        {p.name}
                        <ArrowUpRight />
                      </button>
                    </h2>
                    <div>
                      {p.field} · {p.org}
                    </div>
                    <div className="chips flex">
                      <span>
                        {out
                          ? p.mode
                          : event
                            ? "Competition-based"
                            : "Direct mentorship"}
                      </span>
                      {!out && p.popular && <span>Highly requested</span>}
                      {!out && <small>★ {rating(p.id)}</small>}
                    </div>
                    {out && <p>Research in {p.topic}</p>}
                    <div className="metrics">
                      {p.parts.map((v, i) => (
                        <div key={i}>
                          <div className="flex">
                            {metrics[i]} <b>{v}%</b>
                          </div>
                          <div className="track">
                            <div style={{ width: v + "%" }} />
                          </div>
                        </div>
                      ))}
                    </div>
                    {d.status[p.id] && (
                      <strong>
                        {d.status[p.id] === "Invited"
                          ? "Mentorship invitation"
                          : d.status[p.id]}
                      </strong>
                    )}
                    {mentor && d.notes[p.id] && (
                      <p>
                        {profile.name} · {d.notes[p.id]}
                      </p>
                    )}
                    {event && (
                      <small>
                        Upcoming · {due(event.days).toLocaleDateString()}
                      </small>
                    )}
                    <div className="bottom">{actions(p)}</div>
                  </div>
                );
              })}
            </div>
            {!rows.length && (
              <div className="glass pane">
                No matches here. Try Discover or clear your filters.
              </div>
            )}
            {!out && (
              <a className="referral glass flex" href={path(3)}>
                Looking for a research opportunity? Visit Outreach Hall{" "}
                <ArrowUpRight />
              </a>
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
          <div className="grid">
            {contests.map((x, i) => {
              const a = d.entries[i];
              if (
                (tab === 1 && x.type !== "Hackathon") ||
                (tab === 2 && !a) ||
                !(x.title + x.type + people[x.host].name)
                  .toLowerCase()
                  .includes(q.toLowerCase())
              )
                return null;
              return (
                <div className="glass pane" key={i}>
                  <div className="flex">
                    <Avatar p={people[x.host]} />
                    {people[x.host].name}
                  </div>
                  <small>
                    {x.type} · Due {due(x.days).toLocaleDateString()}
                  </small>
                  <h2>{x.title}</h2>
                  <p>{x.brief}</p>
                  <b>{a?.selected ? 0 : 1} mentorship spot available</b>
                  <button
                    className="dark bottom"
                    onClick={() => open("contest", i)}
                  >
                    {mentor
                      ? "Evaluate entries"
                      : a?.selected
                        ? "Selected"
                        : a?.url
                          ? "View submission"
                          : a
                            ? "Submit project"
                            : "View competition"}
                    <ArrowUpRight />
                  </button>
                </div>
              );
            })}
            <div className="empty pane glass">No competitions here yet.</div>
          </div>
        )}
        {c === 2 &&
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
                      Math.abs(+new Date(m.time) - +new Date(time)) < 1800000,
                  )
                )
                  return alert("Choose a future time without another meeting.");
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
              <label>
                <span>
                  <input
                    type="checkbox"
                    checked={!!d.calendar}
                    onChange={(e) => update({ calendar: e.target.checked })}
                  />{" "}
                  Google Calendar sync · preview only
                </span>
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
                          Calendar sync simulated · Add the event below to save
                          it in Google Calendar.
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
                                  Send {p.name} a progress update on {m.topic}.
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
                                  stamp(+date) + "/" + stamp(+date + 1800000),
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
        <p className="fine">
          Atria preview · Sample directory · Changes saved on this device
        </p>
        {view && (
          <Modal key={view} close={close}>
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
                {out ? (
                  <Composer
                    person={person}
                    profile={profile}
                    queue={(m) => {
                      update({ outbox: [m, ...d.outbox] });
                      T(2);
                      close();
                    }}
                  />
                ) : (
                  <>
                    {actions(person)}
                    <h3>Student reviews · ★ {rating(id)}</h3>
                    {reviews(id).map((m) => (
                      <p key={m.id}>
                        {"★".repeat(m.stars!)} {m.review}
                      </p>
                    ))}
                    {!reviews(id).length && "No reviews yet."}
                  </>
                )}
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
                  F("All");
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
            {view === "contest" && contest && (
              <>
                <h2>{contest.title}</h2>
                {people[contest.host].name} · {contest.type}
                <p>{contest.brief}</p>
                <b>Deadline · {due(contest.days).toLocaleString()}</b>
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
                  <a className="dark" href={path(0) + "?action=1"}>
                    View mentorship decision ↗
                  </a>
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
              </>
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
