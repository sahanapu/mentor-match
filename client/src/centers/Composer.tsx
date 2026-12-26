/** Write to a professor. The student sends it from their own email, never from Atria. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { firstEmail, mailto } from "../lib/outreach";
import type { Person } from "../lib/people";
import { go } from "../lib/query";
import { ms, showDay } from "../lib/time";
import { Problem } from "../ui/Problem";

export function Composer({ person }: { person: Person }) {
  const live = useMember();
  const save = useReducer(reducers.saveDraft);
  const { busy, error, run } = useAction();
  const [to, setTo] = useState(person.email);
  const [start] = useState(() =>
    firstEmail(person, {
      name: live.profile.displayName,
      school: live.profile.org,
      interests: live.tagsOf(live.me.id, "Interest"),
      skills: live.tagsOf(live.me.id, "Skill"),
      project: live.detail?.project ?? "",
      goals: live.detail?.careerGoals ?? "",
    }),
  );
  const [subject, setSubject] = useState(start.subject);
  const [body, setBody] = useState(start.body);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          () => save({ professorId: person.id, toEmail: to, subject, body }),
          () => go({ tab: "outbox" }),
        );
      }}
    >
      <b>A first draft from your profile. Make it yours before you send it.</b>
      <label>
        To
        <input
          type="email"
          value={to}
          required
          placeholder="Find it on their university page"
          onChange={(e) => setTo(e.target.value)}
        />
      </label>
      <label>
        Subject
        <input
          required
          maxLength={150}
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
        />
      </label>
      <label>
        Message
        <textarea
          required
          rows={11}
          minLength={20}
          maxLength={4000}
          value={body}
          onChange={(e) => setBody(e.target.value)}
        />
      </label>
      <Problem text={error} />
      <button className="dark" disabled={busy}>
        {busy ? "Saving…" : "Save to outbox"}
      </button>
      <small>You send it from your own email in the next step.</small>
    </form>
  );
}

export function Outbox({ people }: { people: Person[] }) {
  const live = useMember();
  const markOpened = useReducer(reducers.markDraftOpened);
  const remove = useReducer(reducers.deleteDraft);
  const { busy, error, run } = useAction();
  const drafts = [...live.drafts].sort(
    (a, b) => ms(b.createdAt) - ms(a.createdAt),
  );
  return (
    <div className="pane glass">
      <h2>Outbox</h2>
      <Problem text={error} />
      {drafts.map((d) => (
        <details key={String(d.id)}>
          <summary>
            {people.find((p) => p.id === d.professorId)?.name ?? d.toEmail} ·{" "}
            {d.subject}
            {d.opened && " · Opened in email"}
          </summary>
          <div className="stack">
            <small>
              To {d.toEmail} · Saved {showDay(d.createdAt)}
            </small>
            <p>{d.body}</p>
            <div className="flex">
              <a
                className="dark"
                href={mailto(d.toEmail, d.subject, d.body)}
                onClick={() => void run(() => markOpened({ draftId: d.id }))}
              >
                Open in my email ↗
              </a>
              <button
                disabled={busy}
                onClick={() => void run(() => remove({ draftId: d.id }))}
              >
                Delete
              </button>
            </div>
          </div>
        </details>
      ))}
      {!drafts.length && (
        <p>No drafts yet. Pick a professor and choose Reach out.</p>
      )}
    </div>
  );
}
