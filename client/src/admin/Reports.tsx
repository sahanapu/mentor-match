/** Live numbers about the whole site, as charts and as a table. */
import { useState } from "react";
import { Download } from "lucide-react";
import { useTable } from "spacetimedb/react";
import { tables } from "../module_bindings";
import type { WeekReport } from "../module_bindings/types";
import { download } from "../lib/calendar";
import { toCsv } from "../lib/csv";
import { useNow } from "../lib/live";
import { averageStars, lastWeeks, starCounts, sum } from "../lib/report";
import { ms } from "../lib/time";
import { Columns, Stars } from "./Charts";

/** Weeks start on Monday in UTC on the server, so show that date and not the local one. */
const day = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});
const ranges = { 8: "Last 8 weeks", 26: "Last 6 months", 52: "Last year" };

const blue = "#2454b8";
const teal = "#0c9382";
const rust = "#c2562f";

const columns: [string, (week: WeekReport) => number][] = [
  ["Students", (week) => week.students],
  ["Mentors", (week) => week.mentors],
  ["Companies", (week) => week.companies],
  ["Requests sent", (week) => week.requestsSent],
  ["Requests accepted", (week) => week.requestsAccepted],
  ["Sessions finished", (week) => week.sessionsCompleted],
  ["Reviews", (week) => sum(week.ratings)],
];

export function Reports() {
  const [[report]] = useTable(tables.adminReports);
  const now = useNow();
  const [range, setRange] = useState(8);
  if (!report) return <p className="blank">Loading the numbers…</p>;
  const weeks = lastWeeks(report.weeks, range, now);
  const labels = weeks.map((week) => day.format(ms(week.weekStart)));
  const each = (read: (week: WeekReport) => number) => weeks.map(read);
  const total = (read: (week: WeekReport) => number) => sum(each(read));
  const sent = total((week) => week.requestsSent);
  const accepted = total((week) => week.requestsAccepted);
  const stars = starCounts(weeks);
  const average = averageStars(stars);
  const stats: [string, string | number][] = [
    [
      "Sign-ups",
      total((week) => week.students + week.mentors + week.companies),
    ],
    ["Requests sent", sent],
    ["Requests accepted", sent ? `${accepted} of ${sent}` : 0],
    ["Sessions finished", total((week) => week.sessionsCompleted)],
    ["Average rating", average?.toFixed(1) ?? "None yet"],
    ["Sessions booked", report.sessionsUpcoming],
    ["Open flags", report.openFlags],
  ];
  const busy = weeks
    .filter((week) => columns.some(([, read]) => read(week)))
    .reverse();
  const save = () =>
    download(
      "atria-reports.csv",
      "text/csv",
      toCsv([
        ["Week of", ...columns.map(([name]) => name)],
        ...weeks.map((week) => [
          week.weekStart.toISOString().slice(0, 10),
          ...columns.map(([, read]) => read(week)),
        ]),
      ]),
    );
  return (
    <>
      <div className="tools flex">
        <select
          aria-label="Time range"
          value={range}
          onChange={(e) => setRange(Number(e.target.value))}
        >
          {Object.entries(ranges).map(([count, name]) => (
            <option key={count} value={count}>
              {name}
            </option>
          ))}
        </select>
        <button onClick={save}>
          <Download /> Download as a spreadsheet
        </button>
      </div>
      <div className="numbers">
        {stats.map(([label, value]) => (
          <div className="pane" key={label}>
            <small>{label}</small>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="charts">
        <Columns
          stacked
          title="Sign-ups"
          about="New accounts each week"
          weeks={labels}
          series={[
            { name: "Students", color: blue, values: each((w) => w.students) },
            { name: "Mentors", color: teal, values: each((w) => w.mentors) },
            {
              name: "Companies",
              color: rust,
              values: each((w) => w.companies),
            },
          ]}
        />
        <Columns
          title="Mentor requests"
          about="Requests sent each week, and how many of those were accepted"
          weeks={labels}
          series={[
            { name: "Sent", color: blue, values: each((w) => w.requestsSent) },
            {
              name: "Accepted",
              color: teal,
              values: each((w) => w.requestsAccepted),
            },
          ]}
        />
        <Columns
          title="Sessions"
          about="Finished sessions, by the week they took place"
          weeks={labels}
          series={[
            {
              name: "Finished",
              color: blue,
              values: each((w) => w.sessionsCompleted),
            },
          ]}
        />
        <Stars counts={stars} />
      </div>
      <div
        className="tableWrap"
        role="region"
        aria-label="Numbers by week"
        tabIndex={0}
      >
        <table>
          <caption>The same numbers by week</caption>
          <thead>
            <tr>
              <th>Week of</th>
              {columns.map(([name]) => (
                <th key={name}>{name}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {busy.map((week) => (
              <tr key={ms(week.weekStart)}>
                <td>{day.format(ms(week.weekStart))}</td>
                {columns.map(([name, read]) => (
                  <td key={name}>{read(week)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {!busy.length && (
          <p className="blank">Nothing happened in this time.</p>
        )}
      </div>
    </>
  );
}
