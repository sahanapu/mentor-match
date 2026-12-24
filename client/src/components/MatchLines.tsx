import { useLayoutEffect, useRef, useState } from 'react';

export type Pair = { from: string; to: string; strong?: boolean };

type MatchLinesProps = {
  pairs: Pair[];
  /** Each new line draws itself from left to right. */
  draw?: boolean;
  className?: string;
};

const keyOf = ({ from, to }: Pair) => `${from}-${to}`;

/**
 * Draws a curve between each pair, like a match-the-columns worksheet. Put it inside a `relative`
 * parent and mark both ends with data-line="name". Screen readers skip it, so the words next to
 * the lines must already say what matches.
 */
export function MatchLines({ pairs, draw = false, className = '' }: MatchLinesProps) {
  const svgRef = useRef<SVGSVGElement>(null);
  const [curves, setCurves] = useState<Record<string, string>>({});

  // Measure where each end sits, then again whenever the screen, a card or the font changes size.
  useLayoutEffect(() => {
    const board = svgRef.current!.parentElement!;
    const findEnd = (name: string) => board.querySelector<HTMLElement>(`[data-line="${name}"]`);

    const measure = () => {
      const next: Record<string, string> = {};
      for (const pair of pairs) {
        const from = findEnd(pair.from);
        const to = findEnd(pair.to);
        if (!from || !to) continue;
        const x1 = from.offsetLeft + from.offsetWidth;
        const y1 = from.offsetTop + from.offsetHeight / 2;
        const x2 = to.offsetLeft;
        const y2 = to.offsetTop + to.offsetHeight / 2;
        const middle = (x1 + x2) / 2;
        next[keyOf(pair)] = `M${x1} ${y1}C${middle} ${y1} ${middle} ${y2} ${x2} ${y2}`;
      }
      setCurves(next);
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(board);
    board.querySelectorAll('[data-line]').forEach((end) => observer.observe(end));
    return () => observer.disconnect();
  }, [pairs]);

  return (
    <svg
      ref={svgRef}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 size-full overflow-visible ${className}`}
    >
      {pairs.map((pair, i) => (
        <path
          key={keyOf(pair)}
          d={curves[keyOf(pair)]}
          pathLength={1}
          fill="none"
          stroke="currentColor"
          strokeDasharray={1}
          style={{ animationDelay: `${i * 60}ms` }}
          className={`duration-350 ease-settle [transition-property:d,opacity,stroke-width] ${draw ? 'animate-draw' : ''} ${pair.strong ? 'stroke-3' : 'stroke-[1.5] opacity-60'}`}
        />
      ))}
    </svg>
  );
}
