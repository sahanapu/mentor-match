/** Charts for the admin numbers, drawn with plain HTML and CSS. No chart library. */
import { useState, type KeyboardEvent } from "react";
import { sum, ticks } from "../lib/report";

export type Series = {
  /** What one bar counts, like "Students". */
  name: string;
  color: string;
  values: number[];
};

/** One column per week. Point at a week, tap it, or use the arrow keys to read its numbers. */
export function Columns({
  title,
  about,
  weeks,
  series,
  stacked = false,
}: {
  title: string;
  about: string;
  /** "Dec 21", one per column. */
  weeks: string[];
  series: Series[];
  /** Put the bars on top of each other, when together they make a total. */
  stacked?: boolean;
}) {
  const [shown, show] = useState<number>();
  // The Tab key stops at the chart once. The arrow keys move between the weeks.
  const [stop, setStop] = useState(weeks.length - 1);
  const last = weeks.length - 1;
  const heights = weeks.map((_, i) => {
    const numbers = series.map((s) => s.values[i]);
    return stacked ? sum(numbers) : Math.max(...numbers);
  });
  const marks = ticks(Math.max(...heights));
  const top = marks[marks.length - 1];
  const every = Math.ceil(weeks.length / 5);
  const read = (i: number) =>
    series.map((s) => `${s.name} ${s.values[i]}`).join(", ");

  function move(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "Escape") return show(undefined);
    const from = Math.min(stop, last);
    const to = {
      ArrowLeft: Math.max(0, from - 1),
      ArrowRight: Math.min(last, from + 1),
      Home: 0,
      End: last,
    }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    (event.currentTarget.children[to] as HTMLElement).focus();
  }

  if (!Math.max(...heights))
    return (
      <figure className="pane chart">
        <figcaption>
          <h2>{title}</h2>
          <small>None in this time.</small>
        </figcaption>
      </figure>
    );
  return (
    <figure className="pane chart">
      <figcaption>
        <h2>{title}</h2>
        <small>{about}</small>
      </figcaption>
      {series.length > 1 && (
        <ul className="legend">
          {series.map((s) => (
            <li key={s.name}>
              <i style={{ background: s.color }} />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <div className="graph" onPointerLeave={() => show(undefined)}>
        {marks.map((mark) => (
          <span
            aria-hidden="true"
            className="mark"
            key={mark}
            style={{ bottom: (100 * mark) / top + "%" }}
          >
            <b>{mark.toLocaleString("en-US")}</b>
          </span>
        ))}
        <div
          className={stacked ? "bars stacked" : "bars"}
          role="group"
          aria-label={`${title} by week. Use the arrow keys to move.`}
          onKeyDown={move}
        >
          {weeks.map((week, i) => (
            <button
              key={week}
              aria-label={`Week of ${week}: ${read(i)}`}
              tabIndex={i === Math.min(stop, last) ? 0 : -1}
              onPointerEnter={() => show(i)}
              onFocus={() => {
                setStop(i);
                show(i);
              }}
              onBlur={() => show(undefined)}
            >
              {series.map((s) =>
                s.values[i] ? (
                  <i
                    key={s.name}
                    style={{
                      height: (100 * s.values[i]) / top + "%",
                      background: s.color,
                    }}
                  />
                ) : (
                  // Keeps the other bar on its own side of the column.
                  !stacked && <i key={s.name} />
                ),
              )}
            </button>
          ))}
        </div>
        {shown !== undefined && shown <= last && (
          <div
            aria-hidden="true"
            className="tip"
            style={
              shown < weeks.length / 2
                ? { left: (100 * (shown + 1)) / weeks.length + "%" }
                : { right: (100 * (weeks.length - shown)) / weeks.length + "%" }
            }
          >
            <small>Week of {weeks[shown]}</small>
            {series.map((s) => (
              <span key={s.name}>
                <i style={{ background: s.color }} />
                {s.name} <b>{s.values[shown]}</b>
              </span>
            ))}
          </div>
        )}
      </div>
      <div className="weeks" aria-hidden="true">
        {weeks.map((week, i) => (
          <span key={week}>{(last - i) % every === 0 && <b>{week}</b>}</span>
        ))}
      </div>
    </figure>
  );
}

/** One bar for each number of stars, five first. */
export function Stars({ counts }: { counts: number[] }) {
  const most = Math.max(1, ...counts);
  const total = sum(counts);
  return (
    <figure className="pane chart">
      <figcaption>
        <h2>Ratings</h2>
        <small>
          {total
            ? "How many reviews gave each number of stars"
            : "No reviews in this time."}
        </small>
      </figcaption>
      {total > 0 && (
        <ul className="stars">
          {counts
            .map((count, i) => ({ count, stars: i + 1 }))
            .reverse()
            .map(({ count, stars }) => (
              <li
                key={stars}
                title={`${Math.round((100 * count) / total)}% of reviews`}
              >
                <span>{stars === 1 ? "1 star" : stars + " stars"}</span>
                <span className="bar">
                  <i style={{ width: (100 * count) / most + "%" }} />
                  <b>{count}</b>
                </span>
              </li>
            ))}
        </ul>
      )}
    </figure>
  );
}
