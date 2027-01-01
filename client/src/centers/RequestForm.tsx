/** Ask someone to be your mentor. Where it is set up, an AI can write a first draft to edit. */
import { useRef, useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { canDraftNotes, draftRequest } from "../lib/draft";
import { useMember } from "../lib/live";
import type { Person } from "../lib/people";
import { go } from "../lib/query";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";

const MIN_PROJECT = 20;

export function RequestForm({ person }: { person: Person }) {
  const live = useMember();
  const sendRequest = useReducer(reducers.sendRequest);
  const sending = useAction();
  const drafting = useAction();
  const [project, setProject] = useState(live.detail?.project ?? "");
  const [note, setNote] = useState("");
  const box = useRef<HTMLTextAreaElement>(null);
  // An AI draft that came back after the student had started writing.
  const [spare, setSpare] = useState("");
  const enough = project.trim().length >= MIN_PROJECT;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void sending.run(
          () =>
            sendRequest({
              mentorId: person.id,
              projectSummary: project,
              note,
            }),
          () => {
            say("Request sent to " + person.name + ".");
            go({ tab: "requests" });
          },
        );
      }}
    >
      <h2>Request mentorship</h2>
      To {person.name}
      <label>
        What are you working on?
        <textarea
          rows={3}
          maxLength={800}
          value={project}
          placeholder="A project, a club, or a question you want to figure out"
          onChange={(e) => setProject(e.target.value)}
        />
      </label>
      <label>
        Your note
        <textarea
          ref={box}
          rows={8}
          required
          minLength={20}
          maxLength={2000}
          value={note}
          placeholder={`What would you like ${person.name.split(" ")[0]} to help you with?`}
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {canDraftNotes && (
        <>
          <button
            type="button"
            disabled={drafting.busy || !enough}
            onClick={() =>
              void drafting.run(async () => {
                setSpare("");
                const draft = await draftRequest({
                  mentorName: person.name,
                  mentorField: person.field,
                  mentorInterests: person.topic.split(", ").slice(0, 8),
                  studentInterests: live.tagsOf(live.me.id, "Interest"),
                  projectSummary: project.trim(),
                  goal: (live.detail?.careerGoals ?? "").slice(0, 300),
                });
                // Never write over words the student typed while they waited.
                if (box.current?.value === note) setNote(draft);
                else setSpare(draft);
              })
            }
          >
            {drafting.busy
              ? "Writing a draft…"
              : note
                ? "Replace with an AI draft"
                : "Draft it with AI"}
          </button>
          <small>
            {drafting.busy
              ? "You can keep writing. Your words stay."
              : enough
                ? "AI writes a first draft. Edit it so it sounds like you."
                : `Write at least ${MIN_PROJECT} characters about your work to get an AI draft.`}
          </small>
          {spare && (
            <details open>
              <summary>Your AI draft is ready</summary>
              <p className="written">{spare}</p>
              <button
                type="button"
                onClick={() => {
                  setNote(spare);
                  setSpare("");
                }}
              >
                Use it instead of my note
              </button>
            </details>
          )}
        </>
      )}
      <Problem text={drafting.error || sending.error} />
      <button className="dark" disabled={sending.busy}>
        {sending.busy ? "Sending…" : "Send request"}
      </button>
    </form>
  );
}
