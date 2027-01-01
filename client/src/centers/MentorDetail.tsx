/** A mentor's or professor's profile, with booking, reviews and why they match. */
import { useEffect, useState } from "react";
import { useTable } from "spacetimedb/react";
import { ProfileForm } from "../account/ProfileForm";
import { tables } from "../module_bindings";
import { useMember, useNow } from "../lib/live";
import {
  isSample,
  metrics,
  missing,
  similar,
  universityLogo,
  type Person,
} from "../lib/people";
import { Go } from "../lib/query";
import { ms } from "../lib/time";
import { Modal } from "../ui/Modal";
import { Report } from "../ui/Report";
import { AskResume } from "./AskResume";
import { BookTime } from "./BookTime";
import { MentorPortrait } from "./MentorPortrait";
import { RequestActions } from "./RequestActions";
import { Badges, Reviews } from "./Reviews";
import { Save } from "./Save";
import "./mentor-profile.css";

/** What the student and this person share, and the four scores behind the match. */
function Match({ person: p }: { person: Person }) {
  const [editing, setEditing] = useState(false);
  const prompts = missing(useMember(), p);
  return (
    <section className="mp-match">
      <h2>{p.total}% match</h2>
      {p.reasons.length > 0 ? (
        <ul>
          {p.reasons.map((reason) => (
            <li key={reason}>{reason}</li>
          ))}
        </ul>
      ) : (
        <p>Nothing on your profile overlaps with theirs yet.</p>
      )}
      <dl>
        {metrics.map((label, i) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>
              {prompts[i] ? (
                <button type="button" onClick={() => setEditing(true)}>
                  {prompts[i]}
                </button>
              ) : (
                <>
                  <span className="mp-meter" aria-hidden="true">
                    <i style={{ width: p.parts[i] + "%" }} />
                  </span>
                  {p.parts[i]}%
                </>
              )}
            </dd>
          </div>
        ))}
      </dl>
      <small>
        Each score is how much of their list also appears in your profile.
      </small>
      {editing && (
        <Modal close={() => setEditing(false)}>
          <h2>Matching settings</h2>
          <ProfileForm matching done={() => setEditing(false)} />
        </Modal>
      )}
    </section>
  );
}

type Job = { title: string; where: string; logo?: string };

/** One line of a mentor's work history: "Role · Organization · Dates | logo address". */
function readJob(line: string): Job {
  const [entry, logo] = line.split(/\s+\|\s+/, 2);
  const [role, org, ...rest] = entry.split(" · ");
  const safe =
    logo?.startsWith("https://") ||
    logo?.startsWith("/tools/") ||
    logo?.startsWith("data:image/jpeg;base64,");
  return {
    title: role,
    where: [org, ...rest].filter(Boolean).join(" · "),
    logo: safe ? logo : universityLogo(org ?? role),
  };
}

const list = (text = "", split: string | RegExp = /[,;\n]/) =>
  text
    .split(split)
    .map((entry) => entry.trim())
    .filter(Boolean);

export function MentorDetail({
  person: p,
  people,
}: {
  person: Person;
  people: Person[];
}) {
  const live = useMember();
  const now = useNow();
  const [rows] = useTable(tables.mentorPortfolios);
  const [logos] = useTable(tables.mentorLogos);
  const outreach = p.kind === "Professor";
  const mine = !outreach && p.id === live.me.id;
  const student = live.role === "Student";
  const contest = outreach
    ? undefined
    : live.competitions.find(
        (c) =>
          c.hostId === p.id && c.status.tag === "Open" && ms(c.deadline) > now,
      );
  const portfolio = outreach
    ? undefined
    : rows.find((r) => r.mentorId === p.id);
  const logo =
    (outreach ? "" : logos.find((row) => row.mentorId === p.id)?.image) ||
    universityLogo(p.org);
  const bio = (p.bio || p.headline).split(/\n\s*\n/).filter(Boolean);
  const helps = outreach
    ? list(p.topic, ";")
    : [
        ...new Set([
          ...list(p.topic),
          ...list(portfolio?.mentoringStyle),
          ...p.skills,
        ]),
      ];
  const jobs: Job[] = [
    ...(p.career && !isSample(p)
      ? [{ title: p.career, where: p.org, logo }]
      : []),
    ...list(portfolio?.workHistory, "\n").map(readJob),
  ];
  const others = !outreach && p.full ? similar(people, p) : [];
  useEffect(() => {
    document.title = p.name + " · MentorshipMatch";
  }, [p.name]);
  return (
    <div className="mp">
      <header className="mp-hero">
        <div className="mp-photo">
          <MentorPortrait key={p.photo} photo={p.photo} name={p.name} />
        </div>
        <div className="mp-intro">
          <h1>{p.name}</h1>
          <p>{[p.career, p.field].filter(Boolean).join(" · ")}</p>
          <p className="mp-facts">
            {logo && <img className="school-mark" src={logo} alt="" />}
            {[
              isSample(p) ? "Fictional profile, stock portrait" : p.org,
              !!portfolio?.yearsExperience &&
                portfolio.yearsExperience + " years of experience",
              !outreach && p.mode,
              p.rating > 0 && p.rating.toFixed(1) + " stars",
              !outreach && p.full && "Not taking requests",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="mp-actions">
            {outreach
              ? student && (
                  <Go className="dark" to={{ compose: p.id }}>
                    Reach out
                  </Go>
                )
              : student && (
                  <>
                    <RequestActions
                      person={p}
                      onSchedule={
                        p.slots.length
                          ? () =>
                              document
                                .getElementById("availability")
                                ?.scrollIntoView({ behavior: "smooth" })
                          : undefined
                      }
                      showCompetitions={false}
                    />
                    <a
                      className="button"
                      href={"/centers/conferences?tab=messages&direct=" + p.id}
                    >
                      Message
                    </a>
                    <AskResume mentorId={p.id} />
                  </>
                )}
            {mine && (
              <a className="button" href="/dashboard?panel=profile">
                Edit profile
              </a>
            )}
            {!mine && <Save person={p} />}
          </div>
        </div>
      </header>
      <div className="mp-columns">
        <div>
          {bio.length > 0 && (
            <section>
              <h2>About</h2>
              {bio.map((paragraph, index) => (
                <p key={index}>{paragraph}</p>
              ))}
            </section>
          )}
          {helps.length > 0 && (
            <section>
              <h2>{outreach ? "Research areas" : "Can help with"}</h2>
              <ul className="mp-tags">
                {helps.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ul>
            </section>
          )}
          {jobs.length > 0 && (
            <section>
              <h2>{outreach ? "Position" : "Work"}</h2>
              <ul className="mp-experience">
                {jobs.map(({ title, where, logo }, index) => (
                  <li key={index}>
                    {logo && (
                      <img
                        src={logo}
                        alt=""
                        loading="lazy"
                        onError={(e) => {
                          e.currentTarget.hidden = true;
                        }}
                      />
                    )}
                    <div>
                      <h3>{title}</h3>
                      {where && <p>{where}</p>}
                    </div>
                  </li>
                ))}
              </ul>
              {portfolio?.publications && (
                <a className="textLink" href={portfolio.publications}>
                  Publications
                </a>
              )}
            </section>
          )}
          {p.website && (
            <a
              className="textLink"
              target="_blank"
              rel="noreferrer"
              href={p.website}
            >
              Faculty page
            </a>
          )}
          {!outreach && (
            <section>
              <Badges of={p.id} />
              <Reviews of={p.id} />
            </section>
          )}
          {!outreach && !mine && <Report kind="User" id={p.id} />}
        </div>
        <aside>
          {student && <Match person={p} />}
          {contest && (
            <section>
              <h2>{contest.title}</h2>
              <p>
                {contest.spots > 0
                  ? `${p.name} is choosing ${contest.spots} ${contest.spots === 1 ? "student" : "students"} to mentor from this competition.`
                  : `${p.name} is hosting this competition.`}
              </p>
              <a
                className="textLink"
                href={"/centers/competitions?item=" + contest.id}
              >
                View competition
              </a>
            </section>
          )}
          {!outreach && (p.slots.length > 0 || !contest) && (
            <BookTime key={p.key} person={p} now={now} />
          )}
          {others.length > 0 && (
            <section>
              <h2>Similar mentors with room</h2>
              {others.map((o) => (
                <Go className="textLink" key={o.key} to={{ item: o.id }}>
                  {o.name}
                </Go>
              ))}
            </section>
          )}
        </aside>
      </div>
    </div>
  );
}
