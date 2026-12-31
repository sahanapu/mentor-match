/** Whether a mentor takes new requests, and how many can wait at once. */
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";

export function RequestSettings() {
  const { settings, me } = useMember();
  const save = useReducer(reducers.setMentorSettings);
  const { busy, error, run } = useAction();
  const setting = settings.find((s) => s.userId === me.id);
  if (!setting) return null;
  const { accepting, maxOpenRequests } = setting;
  const change = (next: { accepting?: boolean; maxOpenRequests?: number }) =>
    void run(
      () => save({ accepting, maxOpenRequests, ...next }),
      () => say("Saved."),
    );
  return (
    <section className="mh-card">
      <div className="pair">
        <label>
          New requests
          <select
            value={String(accepting)}
            disabled={busy}
            onChange={(e) => change({ accepting: e.target.value === "true" })}
          >
            <option value="true">Taking requests</option>
            <option value="false">Paused</option>
          </select>
        </label>
        <label>
          How many can wait at once
          <select
            value={maxOpenRequests}
            disabled={busy}
            onChange={(e) => change({ maxOpenRequests: +e.target.value })}
          >
            {Array.from({ length: 20 }, (_, i) => (
              <option key={i}>{i + 1}</option>
            ))}
          </select>
        </label>
      </div>
      <Problem text={error} />
    </section>
  );
}
