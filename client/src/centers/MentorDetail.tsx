import { Timestamp } from "spacetimedb";
import { useEffect, useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import {
  BookOpen,
  Trophy,
  Users,
  MessagesSquare,
  ChevronRight,
  Quote,
  CircleUserRound,
  Star,
} from "lucide-react";
import { reducers, tables } from "../module_bindings";
import { useMember, useNow } from "../lib/live";
import { metrics, similar, type Person } from "../lib/people";
import { Go } from "../lib/query";
import { ms } from "../lib/time";
import { places, centerSlugs } from "../places";
import { Report } from "../ui/Report";
import { SlotPicker } from "./SlotPicker";
import { Modal } from "../ui/Modal";
import { latestRequest } from "./requestState";
import { MatchRadar } from "./MatchRadar";
import { MatchRing } from "./MatchRing";
import { Badges, Reviews, RatingStars, ReviewList } from "./Reviews";
import { RequestActions } from "./RequestActions";
import { Save } from "./Save";
import { MentorPortrait } from "./MentorPortrait";
import { useAction } from "../lib/action";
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
  const [preview, setPreview] = useState(false);
  const slot = person.slots.find((s) => ms(s.startsAt) === chosen?.getTime());
  return (
    <section className="mp-availability">
      <h2>Availability</h2>
      {person.slots.length ? (
        <SlotPicker
          slots={person.slots}
          now={now}
          picked={slot?.id}
          pick={(id) => {
            const opening = person.slots.find((s) => s.id === id);
            if (opening) {
              choose(new Date(ms(opening.startsAt)));
              setPreview(false);
              setTopic("");
            }
          }}
        />
      ) : (
        <p>No upcoming openings.</p>
      )}
      {chosen && (
        <Modal close={() => choose(undefined)}>
          <h2>{person.name}</h2>
          <p>
            {chosen.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {person.mode}
          </p>
          {!slot ? (
            <p>This opening is no longer available.</p>
          ) : preview ? (
            <p>Sample session · {topic}</p>
          ) : sample || request?.status.tag === "Accepted" ? (
            <>
              <label>
                Meeting topic
                <input
                  placeholder="What would you like to discuss?"
                  value={topic}
                  maxLength={80}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>
              {sample ? (
                <button
                  className="dark"
                  disabled={!topic.trim()}
                  onClick={() => setPreview(true)}
                >
                  Preview session
                </button>
              ) : (
                <a
                  className="dark"
                  href={
                    "/centers/conferences?tab=schedule&with=" +
                    request?.id +
                    "&slot=" +
                    slot.id +
                    "&topic=" +
                    encodeURIComponent(topic)
                  }
                >
                  Continue to booking
                </a>
              )}
            </>
          ) : (
            <>
              <p>Booking opens once your mentorship request is accepted.</p>
              <button onClick={() => choose(undefined)}>Close</button>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}

function Match({ person: p }: { person: Person }) {
  return (
    <section className="mp-match">
      <h2>Your match</h2>
      {p.reason && <p>{p.reason}</p>}
      <div className="mp-graphs">
        <MatchRadar person={p} />
        <div className="mp-breakdown">
          <strong>{p.total}%</strong> Match
          {metrics.map((m, i) => (
            <div className="mp-meter" key={m}>
              <span>{m}</span>
              <div>
                <i style={{ width: p.parts[i] + "%" }} />
              </div>
              <b>{p.parts[i]}%</b>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
const sampleProfiles = {
  alex: {
    name: "Alex Morgan",
    career: "Principal Engineer",
    field: "Accessibility",
    org: "Northstar Labs",
    photo: "/mentor0.jpg",
    rating: 4.9,
    parts: [95, 81, 98, 94],
    total: 92,
  },
  jordan: {
    name: "Jordan Lee",
    career: "Product Designer",
    field: "Product design",
    org: "Forma Studio",
    photo: "/mentor1.jpg",
    rating: 4.8,
    parts: [88, 96, 93, 92],
    total: 92,
    bio: "I run design critiques and help students turn early ideas into prototypes they can test and explain.",
  },
  maya: {
    name: "Maya Patel",
    career: "Data Scientist",
    field: "Data science",
    org: "Atlas Research",
    photo: "/mentor2.jpg",
    rating: 5,
    parts: [86, 90, 78, 92],
    total: 87,
    bio: "I help students find a question in messy datasets and turn their analysis into a project they can share.",
  },
};
export type SampleMentorKey = keyof typeof sampleProfiles;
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
    key,
    kind: "Mentor",
    mode: "Remote",
    slots,
    skills: ["React", "Python", "Design systems", "Screen readers"],
    topic: "Career planning, Technical interviews",
    bio: "I lead the team building screen reader testing tools at Northstar Labs. My first project was a bus timetable that I had to navigate using only a keyboard. That experience still shapes how I design software.\n\nBring a prototype or a few lines of code to our first session. We’ll test it together, pick one thing to improve, and turn the result into a portfolio story you can tell in an interview.",
    headline: "",
    email: "",
    saved: false,
    popular: false,
    full: false,
    reason: "",
    ...sampleProfiles[key],
  };
  return person;
}

export function SampleMentor({ sampleKey }: { sampleKey: SampleMentorKey }) {
  const now = useNow();
  return (
    <MentorDetail
      key={sampleKey}
      person={sampleMentor(sampleKey, now)}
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
  const live = useMember(),
    now = useNow(),
    mine = p.id === live.me.id;
  const [rows] = useTable(tables.mentorPortfolios);
  const portfolio =
    sample && p.key === "alex"
      ? {
          yearsExperience: 12,
          mentoringStyle: "Pair programming,Portfolio reviews,Career planning",
          workHistory:
            "Northstar Labs · 2021 – Present\nSenior Engineer · Transit Studio · 2017 – 2021\nFrontend Developer · Fieldwork · 2014 – 2017",
          publications: "",
        }
      : rows.find((r) => !sample && r.mentorId === p.id);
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
            logo: undefined,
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
                  description: "",
                  logo: undefined,
                },
              ]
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
                logo: logo?.startsWith("https://") ? logo : undefined,
              };
            }),
        ];
  const save = useReducer(reducers.saveMentorPortfolio);
  const { busy, error, run } = useAction();
  useEffect(() => {
    document.title = p.name + " · Atria";
  }, [p.name]);
  const icons = [BookOpen, Trophy, Users, MessagesSquare];
  return (
    <div className="mp">
      <aside>
        <a className="mp-brand" href="/dashboard">
          Atria
        </a>
        <nav>
          {places.map((name, i) => {
            const Icon = icons[i];
            return (
              <a
                key={name}
                aria-current={i === 0 ? "page" : undefined}
                href={"/centers/" + centerSlugs[i]}
              >
                <Icon size={18} />
                {name}
              </a>
            );
          })}
        </nav>
        <a href="/dashboard?panel=profile">
          <CircleUserRound />
          My profile
        </a>
      </aside>
      <div className="mp-content">
        <Go className="crumb" to={{}}>
          Mentors {sample && " · Sample profile"} <ChevronRight />{" "}
          <b>{p.name}</b>
        </Go>
        <div className="mp-hero">
          <iframe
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
            <small>{p.org}</small>
            <div className="mp-stats">
              <span className={p.full ? "" : "mp-open"}>
                {p.full ? "At capacity" : "Open for requests"}
              </span>
              {!!p.rating && (
                <span>
                  <Star className="mentor-rating-star" aria-hidden="true" />{" "}
                  {p.rating.toFixed(1)}
                </span>
              )}
              {!!portfolio?.yearsExperience && (
                <span>{portfolio.yearsExperience} years</span>
              )}
              <span>{p.mode}</span>
            </div>
          </div>
          <div className="mp-cta">
            {(sample || live.role === "Student") && (
              <MatchRing score={p.total} showLabel />
            )}
            <div className="mp-actions">
              {sample ? (
                <Go className="dark" to={{}}>
                  Browse mentors →
                </Go>
              ) : (
                <RequestActions person={p} />
              )}
              {!mine && !sample && <Save person={p} />}
            </div>
          </div>
        </div>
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
              <Badges of={p.id} />
            </section>
            <section className="mp-flat">
              <h2>Mentorship style</h2>
              <div className="mp-styles">
                {(portfolio?.mentoringStyle || p.mode)
                  .split(/[,;\n]/)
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
                        type="url"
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
            {(sample || live.role === "Student") && <Match person={p} />}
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
                <Calendar key={p.key} person={p} now={now} sample={sample} />
              </div>
            </div>
          </div>
        </div>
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
      </div>
    </div>
  );
}
