import { metrics, type Person } from "../lib/people";

export function MatchRadar({
  person: p,
  available = true,
  prompts = [],
}: {
  person: Person;
  available?: boolean;
  prompts?: string[];
}) {
  const labels = ["Overall", ...metrics];
  const values = [p.total, ...p.parts];
  function point(i: number, r: number) {
    const angle = (i * Math.PI * 2) / labels.length - Math.PI / 2;
    return [140 + Math.cos(angle) * r, 117 + Math.sin(angle) * r];
  }
  const nodes = values.map((value, i) => point(i, value * 0.84));
  // Pull each edge toward the centre while passing through the exact scores.
  const path = nodes.map(([x, y], i) => {
    const [nextX, nextY] = nodes[(i + 1) % nodes.length];
    const controlX = 140 + ((x + nextX) / 2 - 140) * 0.61;
    const controlY = 117 + ((y + nextY) / 2 - 117) * 0.61;
    return `Q ${controlX} ${controlY} ${nextX} ${nextY}`;
  });
  return (
    <svg
      viewBox="0 -14 280 249"
      role="img"
      aria-label={
        available
          ? "Match scores for available categories"
          : "Match scores unavailable"
      }
    >
      {[21, 42, 63, 84].map((r) => (
        <polygon
          key={r}
          points={labels.map((_, i) => point(i, r)).join(" ")}
          stroke="#d8d8d8"
          strokeWidth=".85"
          fill="none"
        />
      ))}
      {labels.map((label, i) => {
        const [x, y] = point(i, 84);
        const [tx, ty] = point(i, 116);
        return (
          <g key={label}>
            <line x1="140" y1="117" x2={x} y2={y} stroke="#e3e3e3" />
            <text
              opacity={prompts[i - 1] ? 0.45 : 1}
              x={tx}
              y={i === 1 || i === 4 ? ty - 12 : ty}
              textAnchor="middle"
              dominantBaseline="middle"
            >
              {label}
            </text>
          </g>
        );
      })}
      {available && (
        <path
          d={`M ${nodes[0].join(" ")} ${path.join(" ")} Z`}
          fill="#000"
          fillOpacity=".17"
          stroke="#151515"
          strokeWidth="1.6"
        />
      )}
      {available &&
        nodes.map(([x, y], i) =>
          prompts[i - 1] ? null : (
            <g key={i}>
              <title>
                {labels[i]} {values[i]}%
              </title>
              <circle cx={x} cy={y} r="5" fill="#000" stroke="none" />
            </g>
          ),
        )}
    </svg>
  );
}
