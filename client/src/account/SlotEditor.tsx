/** A mentor's open times. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { Timestamp } from "spacetimedb";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { openSlots } from "../lib/people";
import {
  DAY,
  fromInput,
  HOUR,
  MINUTE,
  showClock,
  showTime,
  toInput,
} from "../lib/time";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";

export function SlotEditor() {
  const { slots, me, settings } = useMember();
  const now = useNow();
  const addSlots = useReducer(reducers.addSlots);
  const removeSlot = useReducer(reducers.removeSlot);
  const saveSettings = useReducer(reducers.setMentorSettings);
  const { busy, error, run } = useAction();
  // The next full hour, so the form starts on a sensible time.
  const [time, setTime] = useState(() =>
    toInput(Math.ceil((Date.now() + HOUR) / HOUR) * HOUR),
  );
  const [length, setLength] = useState(30);
  const [weeks, setWeeks] = useState(1);
  const mine = openSlots(slots, me.id, now);
  const setting = settings.find((s) => s.userId === me.id);

  async function add() {
    const first = fromInput(time).toDate();
    const times = Array.from({ length: weeks }, (_, week) => {
      // Adding days to the date, not hours, keeps the same clock time in March and November.
      const start = new Date(first);
      start.setDate(start.getDate() + 7 * week);
      return {
        startsAt: Timestamp.fromDate(start),
        endsAt: Timestamp.fromDate(new Date(+start + length * MINUTE)),
      };
    });
    await addSlots({ times });
    setTime(toInput(+first + DAY));
  }
  return (
    <div className="slots">
      <label>
        Start
        <input
          type="datetime-local"
          value={time}
          min={toInput(now)}
          max={toInput(now + 365 * DAY)}
          onChange={(e) => setTime(e.target.value)}
        />
      </label>
      <div className="pair">
        <label>
          Length
          <select value={length} onChange={(e) => setLength(+e.target.value)}>
            {[15, 30, 45, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label>
          Repeat
          <select value={weeks} onChange={(e) => setWeeks(+e.target.value)}>
            <option value={1}>Just once</option>
            <option value={4}>Weekly for 4 weeks</option>
            <option value={8}>Weekly for 8 weeks</option>
          </select>
        </label>
      </div>
      <button
        type="button"
        className="dark primary"
        disabled={busy}
        onClick={() =>
          void run(add, () =>
            say(weeks === 1 ? "Open time added." : "Open times added."),
          )
        }
      >
        Add open time
      </button>
      <Problem text={error} />
      {mine.length > 0 ? (
        <ul className="slotList">
          {mine.map((slot) => (
            <li key={String(slot.id)}>
              {showTime(slot.startsAt)} to {showClock(slot.endsAt)}
              <button
                type="button"
                className="quiet"
                disabled={busy}
                aria-label={"Remove " + showTime(slot.startsAt)}
                onClick={() =>
                  void run(
                    () => removeSlot({ slotId: slot.id }),
                    () => say("Open time removed."),
                  )
                }
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <small>No open times yet. Students can only book times you add.</small>
      )}
      {setting && (
        <div className="pair">
          <label>
            New requests
            <select
              value={String(setting.accepting)}
              disabled={busy}
              onChange={(e) =>
                void run(
                  () =>
                    saveSettings({
                      accepting: e.target.value === "true",
                      maxOpenRequests: setting.maxOpenRequests,
                    }),
                  () => say("Saved."),
                )
              }
            >
              <option value="true">Taking requests</option>
              <option value="false">Paused</option>
            </select>
          </label>
          <label>
            Most waiting at once
            <select
              value={setting.maxOpenRequests}
              disabled={busy}
              onChange={(e) =>
                void run(
                  () =>
                    saveSettings({
                      accepting: setting.accepting,
                      maxOpenRequests: +e.target.value,
                    }),
                  () => say("Saved."),
                )
              }
            >
              {Array.from({ length: 20 }, (_, i) => (
                <option key={i}>{i + 1}</option>
              ))}
            </select>
          </label>
        </div>
      )}
    </div>
  );
}
