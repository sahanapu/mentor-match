import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Problem } from "../ui/Problem";
import { Avatar } from "../ui/Avatar";

export function JudgePicker({
  selected,
  change,
  contest,
}: {
  selected: bigint[];
  change?: (ids: bigint[]) => void;
  contest?: bigint;
}) {
  const live = useMember();
  const [term, search] = useState("");
  const assign = useReducer(reducers.setJudge);
  const { busy, run, error } = useAction();
  const mentors = live.profiles.filter(
    (p) =>
      p.role.tag === "Mentor" &&
      p.userId !== live.me.id &&
      p.onboarded &&
      !selected.includes(p.userId) &&
      [p.displayName, p.field, p.org]
        .join(" ")
        .toLowerCase()
        .includes(term.toLowerCase().trim()),
  );
  function toggle(judgeId: bigint, assigned: boolean) {
    if (contest !== undefined)
      void run(() => assign({ competitionId: contest, judgeId, assigned }));
    else
      change?.(
        assigned
          ? [...selected, judgeId]
          : selected.filter((id) => id !== judgeId),
      );
  }
  return (
    <div className="judge-picker">
      <h3>Judges</h3>
      <small>
        Judges can read submissions and update the shared score and feedback.
      </small>
      <div className="flex">
        {selected.map((id) => (
          <button
            type="button"
            disabled={busy}
            key={String(id)}
            onClick={() => toggle(id, false)}
          >
            Remove {live.nameOf(id)} ×
          </button>
        ))}
      </div>
      <input
        type="search"
        aria-label="Find judges"
        placeholder="Search mentors by name, field or organization"
        value={term}
        onChange={(e) => search(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter") e.preventDefault();
        }}
      />
      <div className="judge-list">
        {mentors.slice(0, 20).map((p) => (
          <button
            type="button"
            key={String(p.userId)}
            disabled={busy}
            onClick={() => toggle(p.userId, true)}
          >
            <Avatar name={p.displayName} photo={p.photoUrl} />
            <span>
              {p.displayName}
              <small>{p.org || p.field}</small>
            </span>
            + Add
          </button>
        ))}
        {!mentors.length && <small>No other matching mentors.</small>}
      </div>
      <Problem text={error} />
    </div>
  );
}
