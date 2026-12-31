import { useState } from "react";
import { Timestamp } from "spacetimedb";
import { useReducer, useTable } from "spacetimedb/react";
import { Copy, Plus, X } from "lucide-react";
import { reducers, tables } from "../module_bindings";
import type { WeeklyHours, SlotTime } from "../module_bindings/types";
import { useMember, useNow } from "../lib/live";
import { useAction } from "../lib/action";
import { ms, MINUTE } from "../lib/time";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";
import { RequestSettings } from "./RequestSettings";
import { SlotEditor } from "./SlotEditor";

const days = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];
const clock = (n: number) =>
  Number.isFinite(n)
    ? String(Math.floor(n / 60)).padStart(2, "0") +
      ":" +
      String(n % 60).padStart(2, "0")
    : "";
const minutes = (value: string) => {
  const [h, m] = value.split(":").map(Number);
  return h * 60 + m;
};
type Range = { start: number; end: number };
export function Availability() {
  const [rows, ready] = useTable(tables.myWeeklyHours);
  const [weekly, choose] = useState(true);
  return (
    <div className="mh-availability">
      <div className="mh-switch">
        {["Weekly hours", "Individual times"].map((name, i) => (
          <button
            key={name}
            aria-pressed={weekly === (i === 0)}
            onClick={() => choose(i === 0)}
          >
            {name}
          </button>
        ))}
      </div>
      <div hidden={!weekly}>
        <Week key={String(rows[0]?.revision)} saved={rows[0]} ready={ready} />
      </div>
      {!weekly && (
        <section className="mh-card">
          <SlotEditor />
        </section>
      )}
      <RequestSettings />
    </div>
  );
}

function Week({ saved, ready }: { saved?: WeeklyHours; ready: boolean }) {
  const { slots, me } = useMember(),
    now = useNow();
  const [schedule, set] = useState<Range[][]>(() =>
    days.map((_, day) =>
      saved
        ? saved.ranges
            .filter((r) => r.day === day)
            .map(({ start, end }) => ({ start, end }))
        : day > 0 && day < 6
          ? [{ start: 540, end: 1020 }]
          : [],
    ),
  );
  const [duration, length] = useState(saved?.duration ?? 60);
  const [weeks, horizon] = useState(saved?.weeks ?? 2);
  const [copy, select] = useState<number>();
  const [targets, mark] = useState<number[]>([]);
  const { busy, error, run } = useAction();
  const save = useReducer(reducers.publishHours);
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const update = (day: number, ranges: Range[]) =>
    set(schedule.map((old, i) => (i === day ? ranges : old)));
  const ranges = schedule.flatMap((list, day) =>
    list.map((range) => ({ ...range, day })),
  );
  const problem = ranges.find(
    (r, i) =>
      !Number.isFinite(r.start + r.end) ||
      r.end - r.start < duration ||
      ranges
        .slice(0, i)
        .some((o) => r.day === o.day && r.start < o.end && o.start < r.end),
  );
  const mine = slots.filter((s) => s.mentorId === me.id && ms(s.endsAt) > now);
  const fixed = mine.filter(
    (s) => s.booked || !saved?.slotIds.includes(s.id) || ms(s.startsAt) <= now,
  );
  const times: SlotTime[] = [];
  for (let i = 0; i < weeks * 7; i++) {
    const date = new Date(now);
    date.setDate(date.getDate() + i);
    for (const r of schedule[date.getDay()]) {
      for (
        let minute = r.start;
        minute + duration <= r.end;
        minute += duration
      ) {
        const start = new Date(date);
        start.setHours(0, minute, 0, 0);
        const end = new Date(+start + duration * MINUTE);
        if (+start <= now) continue;
        if (
          start.getHours() * 60 + start.getMinutes() !== minute ||
          start.getTimezoneOffset() !== end.getTimezoneOffset() ||
          fixed.some((s) => ms(s.startsAt) < +end && ms(s.endsAt) > +start)
        ) {
          continue;
        }
        times.push({
          startsAt: Timestamp.fromDate(start),
          endsAt: Timestamp.fromDate(end),
        });
      }
    }
  }
  const openings = times
    .sort((a, b) => ms(a.startsAt) - ms(b.startsAt))
    .slice(0, Math.max(0, 200 - fixed.length));
  const warning = problem
    ? "Check " +
      days[problem.day] +
      ". Each range must fit a session and avoid overlap."
    : "";
  return (
    <div className="weekly-layout mh-card">
      <section className="weekly-editor">
        <h2>Weekly hours</h2>
        <p>{zone.replaceAll("_", " ")}</p>
        {days.map((name, i) => {
          const list = schedule[i],
            next = list.length ? Math.max(...list.map((r) => r.end)) : 540;
          return (
            <div className="hours-row" key={name}>
              <div className="hours-day">
                <strong>{name.slice(0, 3)}</strong>
              </div>
              <div className="ranges">
                {!list.length && <span>Unavailable</span>}
                {list.map((r, j) => (
                  <div className="hours-range" key={j}>
                    {(["start", "end"] as const).map((k) => (
                      <input
                        type="time"
                        key={k}
                        aria-label={name + " " + k + " " + (j + 1)}
                        value={clock(r[k])}
                        onChange={(e) =>
                          update(
                            i,
                            list.map((o, n) =>
                              n === j
                                ? { ...o, [k]: minutes(e.target.value) }
                                : o,
                            ),
                          )
                        }
                      />
                    ))}
                    <button
                      aria-label={"Remove " + name + " range " + (j + 1)}
                      onClick={() =>
                        update(
                          i,
                          list.filter((_, n) => n !== j),
                        )
                      }
                    >
                      <X size={17} />
                    </button>
                  </div>
                ))}
              </div>
              <div className="hours-tools">
                <button
                  aria-label={"Add hours on " + name}
                  disabled={list.length >= 10}
                  onClick={() =>
                    update(i, [
                      ...list,
                      {
                        start: Math.min(next, 1439 - duration),
                        end: Math.min(next + duration, 1439),
                      },
                    ])
                  }
                >
                  <Plus size={18} />
                </button>
                <button
                  aria-label={"Copy " + name + " hours"}
                  title="Copy hours"
                  aria-expanded={copy === i}
                  onClick={() => {
                    select(copy === i ? undefined : i);
                    mark([]);
                  }}
                >
                  <Copy size={16} />
                </button>
              </div>
              {copy === i && (
                <div className="copy-hours">
                  <strong>Copy {name} to</strong>
                  <div>
                    <button
                      onClick={() =>
                        mark([1, 2, 3, 4, 5].filter((d) => d !== i))
                      }
                    >
                      Weekdays
                    </button>
                    <button
                      onClick={() =>
                        mark(days.map((_, n) => n).filter((n) => n !== i))
                      }
                    >
                      All days
                    </button>
                  </div>
                  <div>
                    {days.map(
                      (day, n) =>
                        n !== i && (
                          <button
                            key={day}
                            aria-pressed={targets.includes(n)}
                            onClick={() =>
                              mark(
                                targets.includes(n)
                                  ? targets.filter((t) => t !== n)
                                  : [...targets, n],
                              )
                            }
                          >
                            {day.slice(0, 3)}
                          </button>
                        ),
                    )}
                  </div>
                  <button
                    className="dark"
                    disabled={!targets.length}
                    onClick={() => {
                      set(
                        schedule.map((old, n) =>
                          targets.includes(n) ? list : old,
                        ),
                      );
                      select(undefined);
                    }}
                  >
                    Apply to selected days
                  </button>
                  <button onClick={() => select(undefined)}>Cancel</button>
                </div>
              )}
            </div>
          );
        })}
      </section>
      <section className="publish-hours" aria-label="Booking settings">
        <label>
          Session length
          <select value={duration} onChange={(e) => length(+e.target.value)}>
            {[15, 30, 45, 60, 90, 120].map((n) => (
              <option value={n} key={n}>
                {n} minutes
              </option>
            ))}
          </select>
        </label>
        <label>
          Open bookings for
          <select value={weeks} onChange={(e) => horizon(+e.target.value)}>
            {[1, 2, 4, 8].map((n) => (
              <option key={n} value={n}>
                {n} week{n === 1 ? "" : "s"}
              </option>
            ))}
          </select>
        </label>
        {!warning && openings.length < times.length && (
          <small>
            Only the next {openings.length} openings fit the 200-session limit.
          </small>
        )}
        {saved && saved.zone !== zone && (
          <p>
            Previously saved in {saved.zone}. Publishing uses {zone}.
          </p>
        )}
        {!ready && (
          <p role="status">
            Waiting for saved weekly hours. You can still manage individual
            times.
          </p>
        )}
        <Problem text={warning || error} />
        <button
          className="dark"
          disabled={!ready || busy || !!warning}
          onClick={() => {
            if (
              !ranges.length &&
              !confirm("Clear your previous unbooked weekly times?")
            )
              return;
            void run(
              () =>
                save({
                  ranges,
                  duration,
                  weeks,
                  zone,
                  times: openings,
                  revision: saved?.revision ?? 0n,
                }),
              () => say("Availability saved."),
            );
          }}
        >
          {busy ? "Saving…" : "Save availability"}
        </button>
      </section>
    </div>
  );
}
