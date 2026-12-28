import { useState } from "react";

type Point = { label: string; count: number; comparison: number };
export function ActivityChart({
  weeks,
  metric,
  compare,
}: {
  weeks: Point[];
  metric: string;
  compare: string;
}) {
  const [focus, select] = useState<number>();
  const index = focus ?? weeks.length - 1;
  const current = weeks[index];
  const max = Math.max(1, ...weeks.flatMap((w) => [w.count, w.comparison]));
  const step = 600 / (weeks.length - 1);
  const y = (value: number) => 177 - (158 * value) / max;
  function curve(key: "count" | "comparison") {
    return weeks
      .map((w, i) =>
        i === 0
          ? "M0 " + y(w[key])
          : `C${(i - 0.55) * step} ${y(weeks[i - 1][key])},${(i - 0.45) * step} ${y(w[key])},${i * step} ${y(w[key])}`,
      )
      .join(" ");
  }
  return (
    <div className="trend">
      <div className="trend-key">
        <strong>{current.label}</strong>
        <span>
          {metric} <b>{current.count}</b>
        </span>
        <span>
          {compare} <b>{current.comparison}</b>
        </span>
      </div>
      <div className="trend-area">
        <svg
          aria-hidden="true"
          viewBox="0 0 600 184"
          preserveAspectRatio="none"
        >
          <defs>
            <linearGradient id="activity-fill" x2="0" y2="1">
              <stop stopColor="#9281fa" stopOpacity=".42" />
              <stop offset="1" stopColor="#9281fa" stopOpacity=".02" />
            </linearGradient>
          </defs>
          {[19, 58, 98, 138, 177].map((v) => (
            <path
              key={v}
              d={`M0 ${v}H600`}
              stroke="#e2e2ed"
              strokeDasharray="3 5"
            />
          ))}
          <path
            d={curve("count") + " L600 177 H0Z"}
            fill="url(#activity-fill)"
          />
          <path
            d={curve("comparison")}
            fill="none"
            stroke="#23ad9c"
            strokeDasharray="6 5"
            strokeWidth="2.2"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={curve("count")}
            fill="none"
            stroke="#7361ed"
            strokeWidth="2.7"
            vectorEffect="non-scaling-stroke"
          />
          <path
            d={`M${index * step} 0V177`}
            stroke="#aba2ef"
            strokeDasharray="4 4"
          />
        </svg>
        {weeks.map((w, i) => (
          <button
            key={w.label}
            aria-label={`${w.label}, ${w.count} ${metric}, ${w.comparison} ${compare}`}
            onPointerEnter={() => select(i)}
            onClick={() => select(i)}
            onFocus={() => select(i)}
            aria-pressed={index === i}
            style={{
              left: (i * 100) / (weeks.length - 1) + "%",
              top: (y(w.count) * 100) / 184 + "%",
            }}
          />
        ))}
      </div>
      <div className="trend-labels">
        {weeks.map((w, i) => (
          <small
            key={w.label}
            style={{ left: (i * 100) / (weeks.length - 1) + "%" }}
          >
            {w.label}
          </small>
        ))}
      </div>
    </div>
  );
}
