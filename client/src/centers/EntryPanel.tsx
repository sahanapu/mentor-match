/** A student's side of a competition: register, write the project, and see how it went. */
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Competition } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";
import type { Brief } from "./briefs";
import { ProjectEntry, ProjectView } from "./ProjectEntry";

/** The student's own entry in a competition, and the project they saved for it. */
export function useEntry(contest: Competition) {
  const live = useMember();
  const entry = live.mySubmissions.find((s) => s.competitionId === contest.id);
  const project =
    entry && live.projects.find((p) => p.submissionId === entry.id);
  return { entry, project, ready: live.projectsReady };
}

export function Register({
  contest,
  done,
}: {
  contest: Competition;
  done?: () => void;
}) {
  const register = useReducer(reducers.registerEntry);
  const { busy, error, run } = useAction();
  return (
    <>
      <button
        className="dark"
        disabled={busy}
        onClick={() =>
          void run(
            () => register({ competitionId: contest.id }),
            () => {
              say("You're registered.");
              done?.();
            },
          )
        }
      >
        Register
      </button>
      <Problem text={error} />
    </>
  );
}

export function EntryPanel({
  contest,
  open,
  brief,
}: {
  contest: Competition;
  open: boolean;
  brief: Brief;
}) {
  const { entry, project, ready } = useEntry(contest);
  if (entry?.link)
    return (
      <>
        <b>Project submitted</b>
        {project ? (
          <ProjectView project={project} evidenceLabel={brief.extra} />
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
        {entry.score !== undefined ? (
          <p className="written">
            {entry.score} out of 100 · {entry.feedback}
          </p>
        ) : (
          <p>
            {contest.status.tag === "Closed"
              ? "This competition closed before your project was scored."
              : "Waiting for the judges."}
          </p>
        )}
        {entry.placement && (
          <p>
            You placed {["1st", "2nd", "3rd"][entry.placement - 1]}. The badge
            is on your profile.
          </p>
        )}
        {entry.selected && (
          <a className="dark" href="/centers/mentorship?tab=requests">
            You were selected. Answer the invite
          </a>
        )}
      </>
    );
  if (!open) return <p>This competition is closed.</p>;
  if (!entry) return <Register contest={contest} />;
  // Opening before the saved draft arrives would show an empty form.
  if (!ready) return <p role="status">Opening your project…</p>;
  return (
    <ProjectEntry
      key={String(entry.id)}
      competitionId={contest.id}
      saved={project}
      brief={brief}
    />
  );
}
