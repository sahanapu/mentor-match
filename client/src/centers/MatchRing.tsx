import type { CSSProperties } from "react";

export function MatchRing({
  score,
  showLabel = false,
}: {
  score: number;
  showLabel?: boolean;
}) {
  return (
    <div
      className={`match-ring ${showLabel ? "mp-score" : "mentor-match-circle"}`}
      role="img"
      aria-label={`${score}% overall match`}
      style={{ "--match-progress": `${score}%` } as CSSProperties}
    >
      <span aria-hidden="true">
        <strong>{score}%</strong>
        {showLabel && "Match"}
      </span>
    </div>
  );
}
