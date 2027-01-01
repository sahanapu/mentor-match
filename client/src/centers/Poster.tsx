/** Musty's line-art posters. Each competition gets one of the three from its id. */
export function Poster({ id }: { id: bigint }) {
  const art = Number(id % 3n);
  return (
    <div aria-hidden className={"poster art" + art}>
      <svg viewBox="0 0 300 200">
        {/* The slanted lines need more copies to reach the right edge. */}
        {Array.from({ length: art === 1 ? 25 : 18 }, (_, n) =>
          art === 0 ? (
            <ellipse
              key={n}
              cx="150"
              cy="100"
              rx="126"
              ry="43"
              transform={"rotate(" + n * 10 + " 150 100)"}
            />
          ) : art === 1 ? (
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
