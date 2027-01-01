/** How much happened in each of the last eight weeks, one kind of activity at a time. */
import { useState } from "react";
import { DAY } from "../lib/time";

const WEEKS = 8;

export function ActivityChart({
  series,
  now,
}: {
  /** When each thing happened, in milliseconds, under the name to show for it. */
  series: Record<string, number[]>;
  now: number;
}) {
  const names = Object.keys(series);
  const [name, pick] = useState(names[0]);
  // Weeks start on Monday. Noon keeps a clock change from moving the date.
  const monday = new Date(now);
  monday.setHours(12, 0, 0, 0);
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weeks = Array.from({ length: WEEKS }, (_, i) => {
    const middle = +monday - (WEEKS - 1 - i) * 7 * DAY;
    const start = new Date(middle).setHours(0, 0, 0, 0);
    const end = new Date(middle + 7 * DAY).setHours(0, 0, 0, 0);
    return {
      label: new Date(start).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
      }),
      count: series[name].filter((at) => at >= start && at < end).length,
    };
  });
  const most = Math.max(1, ...weeks.map((week) => week.count));
  return (
    <section className="mh-card">
      <div className="mh-toolbar">
        <h2>Last {WEEKS} weeks</h2>
        <select
          aria-label="Activity to show"
          value={name}
          onChange={(event) => pick(event.target.value)}
        >
          {names.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      </div>
      {!weeks.some((week) => week.count) && <p>Nothing in these weeks yet.</p>}
      <ol
        hidden={!weeks.some((week) => week.count)}
        className="weeks-chart"
        aria-label={name + " by week"}
      >
        {weeks.map((week) => (
          <li key={week.label}>
            <b>{week.count}</b>
            <i
              aria-hidden="true"
              style={{ height: (100 * week.count) / most + "%" }}
            />
            <small>{week.label}</small>
          </li>
        ))}
      </ol>
    </section>
  );
}
