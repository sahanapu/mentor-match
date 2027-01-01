/** "Ask for a résumé review": a button, and the form it opens. Students only. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { readResume } from "../lib/resume";
import { say } from "../lib/toast";
import { Modal } from "../ui/Modal";
import { Problem } from "../ui/Problem";
import { latestRequest } from "./requestState";

/** Where a student reads what mentors wrote about their résumé. */
export const feedbackPage = "/centers/mentorship?tab=requests#resume-reviews";

export function AskResume({
  mentorId,
  className,
}: {
  mentorId: bigint;
  className?: string;
}) {
  const live = useMember();
  const [open, setOpen] = useState(false);
  const settings = live.settings.find((s) => s.userId === mentorId);
  const matched = latestRequest(live, mentorId)?.status.tag === "Accepted";
  if (live.role !== "Student" || !(matched || settings?.accepting)) return null;
  const waiting = live.resumeReviews.some(
    (r) => r.mentorId === mentorId && r.status.tag === "Waiting",
  );
  if (waiting)
    return (
      <a className="textLink" href={feedbackPage}>
        Résumé sent. See your request
      </a>
    );
  return (
    <>
      <button type="button" className={className} onClick={() => setOpen(true)}>
        Ask for a résumé review
      </button>
      {open && (
        <Modal close={() => setOpen(false)}>
          <AskForm mentorId={mentorId} done={() => setOpen(false)} />
        </Modal>
      )}
    </>
  );
}

function AskForm({ mentorId, done }: { mentorId: bigint; done: () => void }) {
  const live = useMember();
  const save = useReducer(reducers.saveResume);
  const ask = useReducer(reducers.askResumeReview);
  const { busy, error, run } = useAction();
  const [question, setQuestion] = useState("");
  const name = live.nameOf(mentorId);
  const first = name.split(" ")[0];
  const saved = live.resume;
  async function send(file: File | null) {
    // A browser sends an empty file when none was picked.
    if (file?.size) {
      const text = await readResume(file);
      await save({ fileName: file.name, text });
    }
    await ask({ mentorId, question });
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const file = new FormData(e.currentTarget).get("resume") as File | null;
        void run(
          () => send(file),
          () => {
            say(name + " has your résumé.");
            done();
          },
        );
      }}
    >
      <h2>Ask {first} to read your résumé</h2>
      {saved && (
        <details>
          <summary>{saved.fileName || "Résumé from your profile"}</summary>
          <p className="written resume-text">{saved.text}</p>
        </details>
      )}
      <label>
        {saved ? "Use a newer file (optional)" : "Your résumé"}
        <input type="file" name="resume" accept=".pdf,.txt" required={!saved} />
      </label>
      <label>
        What should {first} look at?
        <textarea
          rows={3}
          required
          minLength={10}
          maxLength={500}
          value={question}
          placeholder="Which project should come first? Is anything unclear?"
          onChange={(e) => setQuestion(e.target.value)}
        />
      </label>
      <small>
        {first} gets a copy of the text. It's erased when they answer. A new
        file also replaces the résumé on your profile.
      </small>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Sending…" : "Send résumé"}
      </button>
    </form>
  );
}
