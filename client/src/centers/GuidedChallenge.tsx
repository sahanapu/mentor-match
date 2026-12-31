/** The page of a sample challenge, which has a longer brief than other competitions. */
import { useState } from "react";
import type { Competition } from "../module_bindings/types";
import { useMember } from "../lib/live";
import { isSample } from "../lib/people";
import { Go } from "../lib/query";
import { DAY, ms, showTime } from "../lib/time";
import { Avatar } from "../ui/Avatar";
import { PersonLink } from "../ui/PersonLink";
import { Report } from "../ui/Report";
import { Guide, guideFor } from "./CompetitionGuides";
import { EntryPanel, Register, useEntry } from "./EntryPanel";
import { HostPanel } from "./HostPanel";

export function GuidedChallenge({
  contest,
  guide,
  open,
}: {
  contest: Competition;
  guide: NonNullable<ReturnType<typeof guideFor>>;
  open: boolean;
}) {
  const live = useMember();
  const { entry, project } = useEntry(contest);
  const [editing, edit] = useState(false);
  const host = live.profileOf(contest.hostId);
  const mine = contest.hostId === live.me.id;
  const student = live.role === "Student";
  function openEntry() {
    edit(true);
    requestAnimationFrame(() =>
      document.getElementById("entry-form")?.scrollIntoView({ block: "start" }),
    );
  }
  const date = (days: number) =>
    new Date(ms(contest.deadline) + days * DAY).toLocaleDateString(undefined, {
      month: "short",
      day: "numeric",
    });
  return (
    <>
      <Go className="crumb" to={{}}>
        All competitions
      </Go>
      <div className="arena">
        <div>
          <small>
            {contest.category}
            {isSample(host) && " · Fictional host"}
          </small>
          <h1>{contest.title}</h1>
          <p className="tagline">{contest.prompt}</p>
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
          <PersonLink id={contest.hostId}>
            <Avatar name={live.nameOf(contest.hostId)} photo={host?.photoUrl} />
            {live.nameOf(contest.hostId)}
          </PersonLink>
          {mine ? (
            <HostPanel contest={contest} />
          ) : (
            student &&
            entry &&
            (entry.link || (editing && open)) && (
              <EntryPanel contest={contest} open={open} brief={guide.brief} />
            )
          )}
          <Guide guide={guide} contest={contest} />
          {!mine && <Report kind="Competition" id={contest.id} />}
        </section>
        <aside>
          <img className="challenge-banner" alt="" src={guide.cover} />
          <small>First place</small>
          <b>{guide.session}</b>
          <small>Deadline</small>
          <b>{showTime(contest.deadline)}</b>
          <small>Team</small>
          <b>Up to {guide.team}, online</b>
          <details>
            <summary>Schedule</summary>
            <p>Entries close · {date(0)}</p>
            <p>
              Judging · {date(1)} to {date(6)}
            </p>
            <p>Results · {date(7)}</p>
          </details>
          {student && entry?.link ? (
            <Go to={{ tab: "entries" }}>My entries</Go>
          ) : !open ? (
            <b>Closed</b>
          ) : !student ? (
            !mine && <p>Open to students.</p>
          ) : !entry ? (
            <Register contest={contest} done={openEntry} />
          ) : (
            <button className="dark" onClick={openEntry}>
              {project ? "Continue submission" : "Start your project"}
            </button>
          )}
        </aside>
      </div>
    </>
  );
}
