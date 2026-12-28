import { useState, type CSSProperties } from "react";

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

export function DemoMatchBadge({
  score,
  profile = false,
}: {
  score: number;
  profile?: boolean;
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className={profile ? "demo-match" : "demo-match demo-match-card"}>
      <button
        type="button"
        aria-label={`${score}% demo match. Show demand`}
        aria-expanded={expanded}
        onClick={() => setExpanded(!expanded)}
      >
        <MatchRing score={score} showLabel={profile} />
      </button>
      {expanded && <span className="demo-demand">Highly requested</span>}
    </div>
  );
}
