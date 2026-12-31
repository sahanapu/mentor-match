/** The project form for a competition. It saves to the server while the student types. */
import { useEffect, useRef, useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { EntryProject, ProjectInput } from "../module_bindings/types";
import { messageOf, useAction } from "../lib/action";
import { inappropriate } from "../lib/moderation";
import { showTime } from "../lib/time";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";
import type { Brief } from "./briefs";

export function ProjectView({
  project: p,
  evidenceLabel = "Supporting link",
}: {
  project: ProjectInput & Partial<EntryProject>;
  evidenceLabel?: string;
}) {
  return (
    <div className="project-review">
      <b>{p.title}</b>
      <p>{p.summary}</p>
      <a href={p.link} target="_blank" rel="noreferrer">
        {p.link}
      </a>
      {p.evidence && (
        <a href={p.evidence} target="_blank" rel="noreferrer">
          {evidenceLabel}
        </a>
      )}
      {p.answers.map((row) => (
        <div key={row.question}>
          <strong>{row.question}</strong>
          <p>{row.answer}</p>
        </div>
      ))}
      {p.savedAt && <small>{showTime(p.savedAt)}</small>}
    </div>
  );
}

const SAVE_AFTER = 700;

/** Saves the newest draft shortly after the typing stops, and before the page goes away. */
function useAutosave(competitionId: bigint) {
  const save = useReducer(reducers.saveEntryDraft);
  const [status, setStatus] = useState("");
  const waiting = useRef<ProjectInput>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  function flush() {
    clearTimeout(timer.current);
    const input = waiting.current;
    if (!input) return;
    waiting.current = undefined;
    save({ competitionId, input }).then(
      () => setStatus(waiting.current ? "Saving…" : "Draft saved"),
      (cause) => setStatus(messageOf(cause)),
    );
  }
  const latest = useRef(flush);
  latest.current = flush;
  useEffect(() => {
    const leave = () => latest.current();
    document.addEventListener("visibilitychange", leave);
    window.addEventListener("pagehide", leave);
    return () => {
      document.removeEventListener("visibilitychange", leave);
      window.removeEventListener("pagehide", leave);
      leave();
    };
  }, []);
  return {
    status,
    queue(input: ProjectInput) {
      waiting.current = input;
      setStatus("Saving…");
      clearTimeout(timer.current);
      timer.current = setTimeout(() => latest.current(), SAVE_AFTER);
    },
    /** Forget what is waiting, because the finished project is about to replace it. */
    stop() {
      clearTimeout(timer.current);
      waiting.current = undefined;
    },
  };
}

export function ProjectEntry({
  competitionId,
  saved,
  brief,
}: {
  competitionId: bigint;
  /** What the student saved before, on any device. */
  saved?: EntryProject;
  brief: Brief;
}) {
  const [draft, set] = useState<ProjectInput>(() => ({
    title: saved?.title ?? "",
    link: saved?.link ?? "",
    summary: saved?.summary ?? "",
    evidence: saved?.evidence ?? "",
    answers: brief.questions.map((question) => ({
      question,
      answer:
        saved?.answers.find((row) => row.question === question)?.answer ?? "",
    })),
  }));
  const [review, preview] = useState(false);
  const submit = useReducer(reducers.submitEntry);
  const autosave = useAutosave(competitionId);
  const { busy, error, run } = useAction();
  const written = (p: ProjectInput) => [
    p.title,
    p.summary,
    ...p.answers.map((row) => row.answer),
  ];
  const flagged = written(draft).some(inappropriate);
  function update(changes: Partial<ProjectInput>) {
    const next = { ...draft, ...changes };
    set(next);
    // The server refuses profanity too, so wait until it is gone.
    if (written(next).some(inappropriate)) autosave.stop();
    else autosave.queue(next);
  }
  const fields = [
    ...written(draft),
    draft.link,
    ...(brief.extra ? [draft.evidence] : []),
  ];
  const filled = fields.filter((v) => v.trim()).length;
  return (
    <div className="project-editor">
      <div className="project-steps">
        <b>{review ? "Review submission" : "Your project"}</b>
        <small>{review ? "2 of 2" : filled + " / " + fields.length}</small>
      </div>
      <progress max={fields.length} value={filled} />
      {review ? (
        <>
          <ProjectView project={draft} evidenceLabel={brief.extra} />
          <p>You can't change it after you submit.</p>
          <Problem text={error} />
          <div className="project-buttons">
            <button disabled={busy} onClick={() => preview(false)}>
              Edit
            </button>
            <button
              className="dark"
              disabled={busy}
              onClick={() => {
                autosave.stop();
                void run(
                  () => submit({ competitionId, input: draft }),
                  () => say("Project submitted."),
                );
              }}
            >
              {busy ? "Submitting…" : "Submit project"}
            </button>
          </div>
        </>
      ) : (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (filled !== fields.length) return;
            preview(true);
            e.currentTarget.parentElement?.scrollIntoView({ block: "nearest" });
          }}
        >
          <label>
            Project title
            <input
              required
              pattern=".*\S.*"
              maxLength={100}
              placeholder={brief.example}
              value={draft.title}
              onChange={(e) => update({ title: e.target.value })}
            />
          </label>
          <label>
            {brief.deliverable}
            <input
              type="url"
              required
              pattern="https://.+"
              maxLength={500}
              placeholder="https://"
              value={draft.link}
              onChange={(e) => update({ link: e.target.value })}
            />
          </label>
          {brief.extra && (
            <label>
              {brief.extra}
              <input
                type="url"
                required
                pattern="https://.+"
                maxLength={500}
                placeholder="https://"
                value={draft.evidence}
                onChange={(e) => update({ evidence: e.target.value })}
              />
            </label>
          )}
          <label>
            Project summary
            <textarea
              required
              minLength={10}
              maxLength={1500}
              rows={3}
              value={draft.summary}
              onChange={(e) => update({ summary: e.target.value })}
            />
          </label>
          {draft.answers.map((row, i) => (
            <label key={row.question}>
              {row.question}
              <textarea
                required
                rows={3}
                maxLength={1200}
                value={row.answer}
                onChange={(e) =>
                  update({
                    answers: draft.answers.map((old, j) =>
                      j === i ? { ...old, answer: e.target.value } : old,
                    ),
                  })
                }
              />
            </label>
          ))}
          <div className="project-buttons">
            <small role={flagged ? "alert" : "status"}>
              {flagged ? (
                "Remove profanity to save."
              ) : (
                <>
                  {autosave.status === "Draft saved" && (
                    <CheckCircle2 size={14} />
                  )}{" "}
                  {autosave.status}
                </>
              )}
            </small>
            <button
              className="dark"
              disabled={flagged || filled !== fields.length}
            >
              Review project
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
