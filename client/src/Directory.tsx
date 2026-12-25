import { useState } from "react";
import { contests, match, type Person } from "./centerData";
export type Ranked = Person & ReturnType<typeof match>;
export type Filters = Record<string, string[]>;
export function facets(p: Ranked, out: boolean, saved: number[]) {
  return {
    Collection: [saved.includes(p.id) ? "Saved" : "Unsaved"],
    Field: [p.field],
    Format: [p.mode],
    ...(out
      ? { Research: [p.topic] }
      : {
          Mentorship: [
            contests.some((c) => c.host === p.id)
              ? "Competition-based"
              : "Direct",
          ],
          Demand: [p.popular ? "Highly requested" : "Standard"],
        }),
    Skills: p.skills.split(" "),
    Organization: [p.org],
    Career: [p.career],
    Compatibility: [
      p.total >= 80 ? "80–100%" : p.total >= 50 ? "50–79%" : "Below 50%",
    ],
    Availability: [["Weekdays", "Weekends", "Evenings"][p.id % 3]],
  } as Filters;
}
export function fits(options: Filters, selected: Filters) {
  return Object.entries(selected).every(
    ([k, v]) => !v.length || v.some((x) => options[k]?.includes(x)),
  );
}
export function FiltersPanel({
  all,
  candidates,
  value,
  apply,
}: {
  all: Filters[];
  candidates: Filters[];
  value: Filters;
  apply: (v: Filters) => void;
}) {
  const [draft, set] = useState(value);
  const count = candidates.filter((o) => fits(o, draft)).length;
  return (
    <>
      <h2>Filters</h2>
      <div className="filterBody">
        {Object.keys(all[0] || {}).map((k, i) => (
          <details key={k} open={i < 2 || !!draft[k]?.length}>
            <summary>
              {k} {draft[k]?.length || ""}
            </summary>
            <div className="choices">
              {[...new Set(all.flatMap((o) => o[k]))].map((x) => {
                const list = draft[k] || [],
                  active = list.includes(x);
                return (
                  <button
                    aria-pressed={active}
                    className={active ? "dark" : ""}
                    key={x}
                    onClick={() =>
                      set({
                        ...draft,
                        [k]: active
                          ? list.filter((t) => t !== x)
                          : [...list, x],
                      })
                    }
                  >
                    {x}
                  </button>
                );
              })}
            </div>
          </details>
        ))}
      </div>
      <div className="sticky flex">
        <button onClick={() => set({})}>Reset</button>
        <button className="dark" onClick={() => apply(draft)}>
          Show {count} {count === 1 ? "result" : "results"}
        </button>
      </div>
    </>
  );
}
export const briefs = [
  [
    "Pick one everyday barrier on campus. Redesign a task like finding an accessible entrance or requesting lecture captions.",
    "A shareable prototype with at least three screens",
    "Two anonymized usability observations and a before-and-after comparison",
    "Accessibility and usability",
  ],
  [
    "Make a commute easier for a student who travels by public transit. Use a public timetable or a clearly labeled sample dataset.",
    "A working demo and repository with setup instructions",
    "A two-minute video showing one complete trip and a service disruption",
    "Reliability and usefulness",
  ],
  [
    "Investigate how one coastline has shifted over time. Compare two dates and explain what the data can and cannot tell us.",
    "A one-page PDF with a map, methods and limitations",
    "A reproducible notebook and citations for each dataset",
    "Quality of evidence",
  ],
];
export function Poster({ index: i }: { index: number }) {
  return (
    <div aria-hidden className={"poster art" + i}>
      <svg viewBox="0 0 300 200">
        {Array.from({ length: 18 }, (_, n) =>
          i === 0 ? (
            <ellipse
              key={n}
              cx="150"
              cy="100"
              rx="126"
              ry="43"
              transform={"rotate(" + n * 10 + " 150 100)"}
            />
          ) : i === 1 ? (
            <path key={n} d={"M" + (n * 14 - 40) + " 210v-90l85 -70v-60"} />
          ) : (
            <path
              key={n}
              d={
                "M-10 " +
                (30 + 9 * n) +
                " C90 " +
                (-90 + 12 * n) +
                " 160 " +
                (190 + 7 * n) +
                " 310 " +
                (12 + 8 * n)
              }
            />
          ),
        )}
      </svg>
    </div>
  );
}
