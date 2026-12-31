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

export function SlotEditor({ showPlan = true }: { showPlan?: boolean }) {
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

  const [day, clock] = time.split("T");
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    return date;
  });
  const valid = !!day && !!clock && new Date(time).getTime() > now;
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
      {showPlan && (
        <div className="slot-plan">
          <div>
            <h3>Choose a day</h3>
            <small>
              Times shown in{" "}
              {Intl.DateTimeFormat()
                .resolvedOptions()
                .timeZone.replaceAll("_", " ")}
            </small>
            <div className="slot-days">
              {days.map((date) => {
                const value = toInput(+date).slice(0, 10);
                return (
                  <button
                    type="button"
                    key={value}
                    aria-pressed={day === value}
                    onClick={() => setTime(value + "T" + (clock || "09:00"))}
                  >
                    {date.toLocaleDateString(undefined, { weekday: "short" })}
                    <b>{date.getDate()}</b>
                  </button>
                );
              })}
            </div>
            <div className="slot-pair">
              <label>
                Date
                <input
                  type="date"
                  value={day}
                  min={toInput(now).slice(0, 10)}
                  max={toInput(now + 365 * DAY).slice(0, 10)}
                  onChange={(e) => setTime(e.target.value + "T" + clock)}
                />
              </label>
              <label>
                Start time
                <input
                  type="time"
                  value={clock}
                  onChange={(e) => setTime(day + "T" + e.target.value)}
                />
              </label>
            </div>
            <h3>Session length</h3>
            <div className="slot-options">
              {[15, 30, 45, 60, 90].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={length === n}
                  onClick={() => setLength(n)}
                >
                  {n} min
                </button>
              ))}
            </div>
            <h3>Repeat</h3>
            <div className="slot-options">
              {[1, 4, 8].map((n) => (
                <button
                  type="button"
                  key={n}
                  aria-pressed={weeks === n}
                  onClick={() => setWeeks(n)}
                >
                  {n === 1 ? "Once" : "Weekly × " + n}
                </button>
              ))}
            </div>
          </div>
          <div className="slot-summary">
            <h3>{weeks === 1 ? "One session" : weeks + " weekly sessions"}</h3>
            <p aria-live="polite">
              {valid
                ? showTime(fromInput(time)) +
                  " to " +
                  showClock(
                    Timestamp.fromDate(
                      new Date(+new Date(time) + length * MINUTE),
                    ),
                  )
                : "Choose a future start time."}
            </p>
            <button
              type="button"
              className="dark primary"
              disabled={busy || !valid}
              onClick={() =>
                void run(add, () =>
                  say(weeks === 1 ? "Open time added." : "Open times added."),
                )
              }
            >
              {weeks === 1 ? "Add open time" : "Add " + weeks + " open times"}
            </button>
          </div>
        </div>
      )}
      <Problem text={error} />
      <h3>Available times · {mine.length}</h3>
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
            Pending request limit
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
