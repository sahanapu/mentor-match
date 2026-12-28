import { demoExperience } from "./demoExperience";
import { rankMentor } from "../lib/mentorFit";
import { ProfileForm } from "../account/ProfileForm";
import { demoCompetitions, demoMentors, requestDemoMeeting } from "./demos";

import { Timestamp } from "spacetimedb";
import { useEffect, useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { ArrowUpRight, Trophy, Quote, Star } from "lucide-react";
import { reducers, tables } from "../module_bindings";
import { useMember, useNow } from "../lib/live";
import {
  matchPrompts,
  universityLogo,
  metrics,
  similar,
  type Person,
} from "../lib/people";
import { Go } from "../lib/query";
import { ms } from "../lib/time";
import { Report } from "../ui/Report";
import { SlotPicker } from "./SlotPicker";
import { Modal } from "../ui/Modal";
import { latestRequest } from "./requestState";
import { MatchRadar } from "./MatchRadar";
import { DemoMatchBadge, MatchRing } from "./MatchRing";
import { Badges, Reviews, RatingStars, ReviewList } from "./Reviews";
import { RequestActions } from "./RequestActions";
import { Save } from "./Save";
import { MentorPortrait } from "./MentorPortrait";
import { useAction } from "../lib/action";
import { Problem } from "../ui/Problem";
import "./mentor-profile.css";

function Calendar({
  person,
  now,
  sample,
}: {
  person: Person;
  now: number;
  sample: boolean;
}) {
  const live = useMember();
  const request = latestRequest(live, person.id);
  const [chosen, choose] = useState<Date>();
  const [topic, setTopic] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState<"Video" | "Chat">("Video");
  const book = useReducer(reducers.bookSession);
  const { busy, error, run } = useAction();
  const slot = person.slots.find((s) => ms(s.startsAt) === chosen?.getTime());
  return (
    <section className="mp-availability">
      <h2>Availability</h2>
      {person.slots.length ? (
        <SlotPicker
          slots={person.slots}
          now={now}
          picked={slot?.id}
          reset={() => {
            choose(undefined);
            setConfirmed(false);
          }}
          pick={(id) => {
            const opening = person.slots.find((s) => s.id === id);
            if (opening) {
              choose(new Date(ms(opening.startsAt)));
              setConfirmed(false);
            }
          }}
        />
      ) : (
        <p>No upcoming openings.</p>
      )}
      {chosen && (
        <div className="mp-session-details">
          <h3>Meeting details</h3>
          <p>
            {chosen.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {person.mode}
          </p>
          {confirmed ? (
            <>
              <p role="status">
                {sample
                  ? "Meeting requested. Pending mentor approval."
                  : "Meeting scheduled."}
              </p>
              <a
                className="dark"
                href={
                  sample
                    ? `/centers/conferences?tab=requests&day=${chosen.getTime()}`
                    : "/centers/conferences"
                }
              >
                {sample ? "View meeting request" : "View sessions"}
              </a>
            </>
          ) : !slot ? (
            <p>This opening is no longer available.</p>
          ) : sample || request?.status.tag === "Accepted" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                const agenda = topic.trim() || "Mentorship session";
                if (sample) {
                  requestDemoMeeting(live.me.id, {
                    mentor: person.name,
                    topic: agenda,
                    startsAt: chosen.getTime(),
                  });
                  setConfirmed(true);
                } else if (request) {
                  void run(
                    () =>
                      book({
                        requestId: request.id,
                        slotId: slot.id,
                        topic: agenda,
                        mode: { tag: mode },
                      }),
                    () => setConfirmed(true),
                  );
                }
              }}
            >
              <label>
                Anything you’d like to discuss? (optional)
                <textarea
                  rows={3}
                  placeholder="Share a question, goal, or project you’d like help with"
                  maxLength={150}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>
              {!sample && (
                <label>
                  How you’ll meet
                  <select
                    value={mode}
                    onChange={(event) =>
                      setMode(event.target.value === "Chat" ? "Chat" : "Video")
                    }
                  >
                    <option value="Video">Video call</option>
                    <option value="Chat">Text chat</option>
                  </select>
                </label>
              )}
              <Problem text={error} />
              <button className="dark" disabled={busy}>
                {busy
                  ? "Booking…"
                  : sample
                    ? "Request meeting"
                    : "Schedule meeting"}
              </button>
            </form>
          ) : (
            <p>Booking opens once your mentorship request is accepted.</p>
          )}
        </div>
      )}
    </section>
  );
}

function Match({ person: p }: { person: Person }) {
  const [editing, setEditing] = useState(false);
  const prompts = matchPrompts(useMember(), p);
  return (
    <section className="mp-match">
      <h2>Your match</h2>
      {p.kind === "Professor" && (
        <small>
          Expertise is a fixed demo estimate based on the professor’s title and
          listed research areas.
        </small>
      )}
      {editing && (
        <Modal close={() => setEditing(false)}>
          <h2>Matching settings</h2>
          <ProfileForm matching done={() => setEditing(false)} />
        </Modal>
      )}
      {p.reason && <p>{p.reason}</p>}
      <div className="mp-graphs">
        <MatchRadar person={p} prompts={prompts} />
        <div className="mp-breakdown">
          <strong>{p.total}%</strong> Match
          {metrics.map((m, i) =>
            prompts[i] ? (
              <div className="mp-meter match-missing" key={m}>
                <span>{m}</span>
                <em>
                  {prompts[i].includes("unavailable") ? (
                    prompts[i]
                  ) : (
                    <button type="button" onClick={() => setEditing(true)}>
                      {prompts[i]}
                    </button>
                  )}
                </em>
              </div>
            ) : (
              <div className="mp-meter" key={m}>
                <span>{m}</span>
                <div>
                  <i style={{ width: p.parts[i] + "%" }} />
                </div>
                <b>{p.parts[i]}%</b>
              </div>
            ),
          )}
        </div>
      </div>
    </section>
  );
}
const sampleProfiles = {
  ...demoMentors,
  alex: {
    name: "Alex Morgan",
    career: "Principal Engineer",
    field: "Accessibility",
    org: "Northstar Labs",
    photo: "/mentor0.jpg",
    rating: 4.9,
  },
  jordan: {
    name: "Jordan Lee",
    skills: ["Figma", "Prototyping", "User research"],
    topic: "Product design, Accessibility",
    career: "Product Designer",
    field: "Product design",
    org: "Forma Studio",
    photo: "/mentor1.jpg",
    rating: 4.8,
    bio: "I run design critiques and help students turn early ideas into prototypes they can test and explain.",
  },
  maya: {
    name: "Maya Patel",
    skills: ["Python", "SQL", "Statistics"],
    topic: "Data science, Machine learning",
    career: "Data Scientist",
    field: "Data science",
    org: "Atlas Research",
    photo: "/mentor2.jpg",
    rating: 5,
    bio: "I help students find a question in messy datasets and turn their analysis into a project they can share.",
  },
};
export type SampleMentorKey = string;
export const sampleMentorKeys = Object.keys(
  sampleProfiles,
) as SampleMentorKey[];

export function sampleMentor(key: SampleMentorKey, now: number): Person {
  const slots = [
    1, 1, 1, 2, 4, 4, 6, 8, 9, 11, 13, 16, 20, 23, 27, 31, 35, 39,
  ].map((days, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() + days);
    date.setHours([10, 14, 16, 17][i % 4], 0, 0, 0);
    return {
      id: BigInt(i + 1),
      mentorId: 0n,
      booked: false,
      startsAt: new Timestamp(BigInt(date.getTime()) * 1000n),
      endsAt: new Timestamp(BigInt(date.getTime() + 1800000) * 1000n),
    };
  });
  const person: Person = {
    id: 0n,
    parts: [0, 0, 0, 0],
    total: 0,
    key,
    kind: "Mentor",
    mode: "Remote",
    slots,
    skills: ["React", "Python", "Design systems", "Screen readers"],
    topic: demoMentors[key]?.field ?? "Career planning, Technical interviews",
    bio: "I lead the team building screen reader testing tools at Northstar Labs. My first project was a bus timetable that I had to navigate using only a keyboard. That experience still shapes how I design software.\n\nBring a prototype or a few lines of code to our first session. We’ll test it together, pick one thing to improve, and turn the result into a portfolio story you can tell in an interview.",
    headline: "",
    email: "",
    saved: false,
    popular: false,
    full: false,
    reason: "",
    ...(sampleProfiles as Record<string, (typeof sampleProfiles)["alex"]>)[key],
    ...(demoCompetitions.some((contest) => contest.key === key)
      ? { slots: [] }
      : {}),
  };
  return person;
}

export function SampleMentor({ sampleKey }: { sampleKey: SampleMentorKey }) {
  const now = useNow();
  const live = useMember();
  return (
    <MentorDetail
      key={sampleKey}
      person={rankMentor(live, sampleMentor(sampleKey, now), now)}
      people={[]}
      sample
    />
  );
}
export function MentorDetail({
  sample = false,
  person: p,
  people,
}: {
  sample?: boolean;
  person: Person;
  people: Person[];
}) {
  const contest = sample
    ? demoCompetitions.find((entry) => entry.key === p.key)
    : undefined;

  const live = useMember(),
    now = useNow(),
    outreach = p.kind === "Professor",
    mine = !outreach && p.id === live.me.id;
  const hosting =
    !sample &&
    !outreach &&
    live.competitions.find(
      (c) =>
        c.hostId === p.id &&
        c.status.tag === "Open" &&
        ms(c.deadline) > now,
    );
  const contestHref = contest
    ? "/centers/competitions?demo=" + contest.key
    : hosting
      ? "/centers/competitions?item=" + hosting.id
      : undefined;
  const [scheduling, setScheduling] = useState(false);
  const openCalendar = () => setScheduling(true);
  const [rows] = useTable(tables.mentorPortfolios);
  const [logos]=useTable(tables.mentorLogos);
  const companyLogo=(!sample&&!outreach?logos.find(row=>row.mentorId===p.id)?.image:undefined) || universityLogo(p.org);
  const portfolio =
    sample && p.key === "alex"
      ? {
          yearsExperience: 12,
          mentoringStyle: "Pair programming,Portfolio reviews,Career planning",
          workHistory:
            "Northstar Labs · 2021 – Present\nSenior Engineer · Transit Studio · 2017 – 2021\nFrontend Developer · Fieldwork · 2014 – 2017",
          publications: "",
        }
      : rows.find((r) => !sample && !outreach && r.mentorId === p.id);
  const bio = (
    p.bio ||
    p.headline ||
    [p.career, p.org].filter(Boolean).join(" · ")
  ).split(/\n\s*\n/);
  const experience =
    sample && p.key === "alex"
      ? [
          {
            org: "Northstar Labs",
            role: "Principal Engineer · 2021–Present",
            description:
              "Lead the team behind a screen reader testing toolkit. Built accessibility checks into the release process and coach engineers through their first design reviews.",
            logo: "/tools/typescript.svg",
          },
          {
            org: "Accessible trip planner",
            role: "React project · 2017–2021",
            description:
              "Built trip planning tools with transit riders and made route changes easier to navigate with a keyboard and screen reader.",
            logo: "/experience-react.svg",
          },
          {
            org: "Community sites",
            role: "HTML5 project · 2014–2017",
            description:
              "Built responsive sites for community organizations and created reusable components for small teams.",
            logo: "/experience-html5.svg",
          },
        ]
      : [
          ...(p.org || p.career
            ? [
                {
                  org: p.org || p.career,
                  role: p.org ? p.career : "",
                  description: outreach
                    ? "Research focus: " + p.topic.split(";")[0]
                    : p.skills.join(" · "),
                  logo:
                    universityLogo(p.org) ??
                    (sample
                      ? p.org === "Atria demo"
                        ? "/tools/atria.svg"
                        : p.key === "maya"
                          ? "/tools/jupyter.svg"
                          : "/tools/photoshop.svg"
                      : undefined),
                },
              ]
            : []),
          ...(sample ? demoExperience(p.key) : []),
          ...(outreach && p.topic.includes(";")
            ? p.topic
                .split(";")
                .slice(1, 3)
                .map((area) => ({
                  org: area.trim(),
                  role: "Research area · " + p.org,
                  description: "",
                  logo: universityLogo(p.org),
                }))
            : []),
          ...(portfolio?.workHistory ?? "")
            .split("\n")
            .map((line) => line.trim())
            .filter(Boolean)
            .map((line) => {
              const [entry, logo] = line.split(/\s+\|\s+/, 2);
              const [role, org, ...rest] = entry.split(" · ");
              return {
                org: org ?? role,
                role: org ? [role, ...rest].join(" · ") : "",
                description: "",
                logo: logo?.startsWith("https://")
                  ? logo
                  : universityLogo(org ?? role),
              };
            }),
        ];
  const save = useReducer(reducers.saveMentorPortfolio);
  const { busy, error, run } = useAction();
  useEffect(() => {
    document.title = p.name + " · Atria";
  }, [p.name]);
  return (
    <div className="mp">
      <div className="mp-content">
        <div className="mp-hero">
          <iframe
            className="mp-profile-ribbon"
            tabIndex={-1}
            aria-hidden="true"
            title="Iridescent ribbon"
            src="/iridescent-ribbon/index.html?layout=profile"
          />
          <div className="mp-photo">
            <MentorPortrait key={p.photo} photo={p.photo} name={p.name} />
          </div>
          <div className="mp-intro">
            <h1>{p.name}</h1>
            <p>{[p.career, p.field].filter(Boolean).join(" · ")}</p>
            <small>
              {companyLogo && (
                <img
                  className="school-mark"
                  src={companyLogo}
                  alt=""
                />
              )}
              {p.org}
              {p.key.startsWith("demo-") &&
                " · Fictional profile, stock portrait"}
            </small>
            <div className="mp-stats">
              {!outreach && !contestHref && (
                <span className={p.full ? "" : "mp-open"}>
                  {p.full ? "At capacity" : "Open for requests"}
                </span>
              )}
              {!!p.rating && (
                <span>
                  <Star className="mentor-rating-star" aria-hidden="true" />{" "}
                  {p.rating.toFixed(1)}
                </span>
              )}
              {!!portfolio?.yearsExperience && (
                <span>{portfolio.yearsExperience} years</span>
              )}
              {!outreach && <span>{p.mode}</span>}
            </div>
          </div>
          <div className="mp-cta">
            {sample ? (
              <DemoMatchBadge score={p.total} profile />
            ) : (
              !contestHref &&
              live.role === "Student" && <MatchRing score={p.total} showLabel />
            )}
            <div className="mp-actions">
              {outreach ? (
                live.role === "Student" && (
                  <Go className="dark" to={{ compose: p.id }}>
                    Reach out
                  </Go>
                )
              ) : sample ? (
                <button className="dark" onClick={openCalendar}>
                  Schedule a meeting
                </button>
              ) : (
                <RequestActions person={p} onSchedule={openCalendar} showCompetitions={false} />
              )}
              {!outreach && contestHref && (
                <a className="mp-contest-action" href={contestHref}>
                  <Trophy aria-hidden="true" />
                  <span>View competition</span>
                  <ArrowUpRight aria-hidden="true" />
                </a>
              )}
              {!outreach &&
                (sample || (live.role==="Student"&&!mine)) && (
                  <a
                    className="text-mentor"
                    href={
                      "/centers/conferences?tab=messages&" +
                      (sample ? "sample=" + p.key : "direct=" + p.id)
                    }
                  >
                    Send a text
                  </a>
                )}
              {!mine && !sample && <Save person={p} />}
            </div>
          </div>
        </div>
        {scheduling && (
          <Modal close={() => setScheduling(false)}>
            <h2>Schedule a meeting with {p.name}</h2>
            <Calendar person={p} now={now} sample={sample} />
          </Modal>
        )}
        <div className="mp-columns">
          <div>
            <section className="mp-flat">
              <h2>About</h2>
              <div className="mp-about-text">
                <Quote aria-hidden="true" />
                {bio.filter(Boolean).map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
              </div>
              {!outreach && <Badges of={p.id} />}
            </section>
            <section className="mp-flat">
              <h2>{outreach ? "Research areas" : "Mentorship style"}</h2>
              <div className="mp-styles">
                {(outreach
                  ? p.topic.split(";")
                  : [
                      ...(portfolio?.mentoringStyle?.split(/[,;\n]/) ?? []),
                      ...p.skills,
                      ...(!portfolio?.mentoringStyle && !p.skills.length
                        ? [p.mode]
                        : []),
                    ]
                )
                  .map((t) => t.trim())
                  .filter(Boolean)
                  .map((t, i) => (
                    <div
                      key={i}
                      className={"mp-style-photo mp-style-" + (i % 3)}
                    >
                      <span>{t}</span>
                    </div>
                  ))}
              </div>
            </section>
            <section className="mp-flat mp-experience-section">
              <h2>Experience</h2>
              {experience.length ? (
                <ul className="mp-experience">
                  {experience.map(({ org, role, description, logo }, index) => (
                    <li key={index}>
                      <span className="mp-org-mark">
                        {logo && (
                          <img
                            key={logo}
                            src={logo}
                            alt=""
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.hidden = true;
                            }}
                          />
                        )}
                      </span>
                      <div>
                        <h3>{org}</h3>
                        {role && <p className="mp-role">{role}</p>}
                        {description && (
                          <p className="mp-work">{description}</p>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p>No experience listed yet.</p>
              )}
              {p.website && (
                <a target="_blank" rel="noreferrer" href={p.website}>
                  Faculty profile ↗
                </a>
              )}
              {portfolio?.publications && (
                <a href={portfolio.publications}>View publications ↗</a>
              )}
            </section>
            {mine && (
              <section>
                <details>
                  <summary>Edit portfolio</summary>
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const f = new FormData(e.currentTarget);
                      void run(() =>
                        save({
                          mentoringStyle: String(f.get("style")),
                          workHistory: String(f.get("work")),
                          publications: String(f.get("url")),
                          yearsExperience: Number(f.get("years")),
                        }),
                      );
                    }}
                  >
                    <label>
                      Mentorship style
                      <textarea
                        name="style"
                        maxLength={500}
                        defaultValue={portfolio?.mentoringStyle}
                      />
                    </label>
                    <label>
                      Experience · Role · Organization · Dates | optional HTTPS
                      logo URL
                      <textarea
                        name="work"
                        maxLength={2000}
                        defaultValue={portfolio?.workHistory}
                      />
                    </label>
                    <label>
                      Publications URL
                      <input
                        name="url"
                        type="url" data-moderate
                        defaultValue={portfolio?.publications}
                      />
                    </label>
                    <label>
                      Years of experience
                      <input
                        name="years"
                        type="number"
                        min="0"
                        max="100"
                        defaultValue={portfolio?.yearsExperience}
                      />
                    </label>
                    <button disabled={busy}>Save portfolio</button>
                    {error}
                  </form>
                </details>
                <a href="/dashboard?panel=profile">Edit profile</a>
              </section>
            )}
          </div>
          <div>
            {!contestHref && (sample || live.role === "Student") && (
              <Match person={p} />
            )}
            {!outreach && (
              <div className="mp-appointments">
                <div className="mp-appointment-grid">
                  <section className="mp-review-column">
                    {sample ? (
                      <ReviewList
                        entries={[
                          [
                            "Maya R.",
                            5,
                            "We tested my signup flow with a screen reader and found a bug I had missed.",
                          ],
                          [
                            "Sam T.",
                            5,
                            "We practiced explaining my capstone in two minutes. I felt ready for the interview.",
                          ],
                          [
                            "Priya D.",
                            5,
                            "I left with three concrete changes to make to my portfolio.",
                          ],
                          [
                            "Jamie K.",
                            4,
                            "The feedback was specific and easy to act on. I wish we had a few more minutes for questions.",
                          ],
                          [
                            "Taylor W.",
                            5,
                            "We broke my project into a first step I could finish before our next session.",
                          ],
                          [
                            "Riley N.",
                            5,
                            "I appreciated the written recap and the examples we walked through together.",
                          ],
                        ]
                          .slice(p.key === "alex" ? 0 : 2)
                          .map(([name, rating, comment]) => (
                            <div key={name}>
                              <p>
                                <RatingStars rating={Number(rating)} /> {name}
                              </p>
                              <blockquote>{comment}</blockquote>
                            </div>
                          ))}
                      />
                    ) : (
                      <Reviews of={p.id} />
                    )}
                  </section>
                  {contest ? (
                    <div className="mp-contest-gate">
                      <div
                        inert
                        aria-hidden="true"
                        className="mp-contest-calendar"
                      >
                        <Calendar
                          person={sampleMentor("alex", now)}
                          now={now}
                          sample
                        />
                      </div>
                      <a className="dark mp-contest-action" href={contestHref}>
                        <Trophy aria-hidden="true" />{" "}
                        <span>
                          Enter competition
                          <small>For a chance at mentorship</small>
                        </span>
                      </a>
                    </div>
                  ) : (
                    <Calendar
                      key={p.key}
                      person={p}
                      now={now}
                      sample={sample}
                    />
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
        {!outreach && (
          <div className="mp-profile-footer">
            {p.full && (
              <section>
                {similar(people, p).map((o) => (
                  <Go key={o.key} to={{ item: o.id }}>
                    {o.name}
                  </Go>
                ))}
              </section>
            )}
            {!mine && !sample && <Report kind="User" id={p.id} />}
          </div>
        )}
      </div>
    </div>
  );
}
