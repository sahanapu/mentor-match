/** For the host of a competition: score entries, invite students, and close it. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Competition, Submission } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { say } from "../lib/toast";
import { useMember } from "../lib/live";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Report } from "../ui/Report";
import { ProjectView } from "./ProjectEntry";

export function HostPanel({ contest }: { contest: Competition }) {
  const live = useMember();
  const host = contest.hostId === live.me.id;
  const close = useReducer(reducers.closeCompetition);
  const { busy, error, run } = useAction();
  const [sure, setSure] = useState(false);
  const entries = live.hostSubmissions.filter(
    (s) => s.competitionId === contest.id,
  );
  const submitted = entries
    .filter((s) => s.link)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || Number(a.id - b.id));
  const closed = contest.status.tag === "Closed";
  // Saying no to an invitation gives the spot back.
  const saidNo = (studentId: bigint) => {
    const invites = live.requests.filter(
      (r) =>
        r.invited && r.studentId === studentId && r.mentorId === contest.hostId,
    );
    const latest = invites.sort((a, b) => Number(b.id - a.id))[0];
    return latest?.status.tag === "Declined";
  };
  const taken = entries.filter((s) => s.selected && !saidNo(s.studentId));
  const spotsLeft = contest.spots - taken.length;
  const unscored = submitted.filter((s) => s.score === undefined).length;
  return (
    <>
      <p>
        {entries.length} registered · {submitted.length} submitted
      </p>
      {submitted.map((entry) => (
        <Entry
          key={String(entry.id)}
          entry={entry}
          closed={closed}
          canInvite={host && spotsLeft > 0}
          declined={host && entry.selected && saidNo(entry.studentId)}
        />
      ))}
      {!submitted.length && <p>No submissions yet.</p>}
      {!host ? null : closed ? (
        <b>Closed. The top three have their badges.</b>
      ) : sure ? (
        <>
          <p>
            Closing ends submissions, makes scores final and gives badges to the
            top three.
            {unscored > 0 &&
              ` ${unscored} ${unscored === 1 ? "entry has" : "entries have"} no score yet.`}
          </p>
          <div className="flex">
            <button
              className="dark"
              disabled={busy}
              onClick={() =>
                void run(
                  () => close({ competitionId: contest.id }),
                  () => say("Competition closed."),
                )
              }
            >
              Close it
            </button>
            <button onClick={() => setSure(false)}>Not yet</button>
          </div>
        </>
      ) : (
        <button onClick={() => setSure(true)}>Close and award badges</button>
      )}
      <Problem text={error} />
    </>
  );
}

function Entry({
  entry,
  closed,
  canInvite,
  declined,
}: {
  entry: Submission;
  closed: boolean;
  canInvite: boolean;
  declined: boolean;
}) {
  const live = useMember();
  const score = useReducer(reducers.scoreSubmission);
  const invite = useReducer(reducers.inviteEntrant);
  const { busy, error, run } = useAction();
  const project = live.projects.find((p) => p.submissionId === entry.id);
  const scored = entry.score !== undefined;
  // Only decided once, so saving a score doesn't fold the card you're working in.
  const [open, setOpen] = useState(!scored);
  return (
    <article>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>
        {live.nameOf(entry.studentId)}
        {scored && " · " + entry.score + "/100"}
        {entry.selected &&
          (declined ? " · Declined your invite" : " · Invited")}
        {open ? " · Hide" : " · Review"}
      </button>
      <div className="stack" hidden={!open}>
        <PersonLink id={entry.studentId}>See their profile</PersonLink>
        {project ? (
          <ProjectView project={project} />
        ) : (
          <>
            <p className="written">{entry.summary}</p>
            <a
              className="textLink"
              href={entry.link}
              target="_blank"
              rel="noreferrer"
            >
              {entry.link}
            </a>
          </>
        )}
        {closed ? (
          scored && <p className="written">{entry.feedback}</p>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = new FormData(e.currentTarget);
              void run(
                () =>
                  score({
                    submissionId: entry.id,
                    score: Number(form.get("score")),
                    feedback: String(form.get("feedback")),
                  }),
                () => say("Evaluation saved."),
              );
            }}
          >
            <label>
              Score out of 100
              <input
                name="score"
                type="number"
                min="0"
                max="100"
                defaultValue={entry.score}
                required
              />
            </label>
            <label>
              Feedback
              <textarea
                name="feedback"
                required
                maxLength={1000}
                defaultValue={entry.feedback}
              />
            </label>
            <button disabled={busy}>
              {scored ? "Update evaluation" : "Save evaluation"}
            </button>
          </form>
        )}
        {scored && !entry.selected && canInvite && (
          <button
            className="dark"
            disabled={busy}
            onClick={() =>
              void run(
                () => invite({ submissionId: entry.id }),
                () => say("Invitation sent."),
              )
            }
          >
            Invite to mentorship
          </button>
        )}
        <Problem text={error} />
        <Report kind="Submission" id={entry.id} />
      </div>
    </article>
  );
}
