import { useLayoutEffect, useMemo, useRef } from 'react';
import { MatchLines } from '../../components/MatchLines';
import { Badge } from '../../components/ui/Badge';
import { INTERESTS, inWords, type Interest, type Match } from './demo';

type MatchBoardProps = {
  picked: Interest[];
  onToggle: (interest: Interest) => void;
  matches: Match[];
  chosenId?: string;
  onChoose: (mentorId: string) => void;
};

/** The dot a line starts or ends at. */
function Dot({ side, filled }: { side: 'left' | 'right'; filled: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute top-1/2 size-3 -translate-y-1/2 rounded-full border-2 ${side === 'left' ? '-left-1.5' : '-right-1.5'} ${filled ? 'border-primary bg-white ring-2 ring-white' : 'border-white bg-primary'}`}
    />
  );
}

/** When the order changes, each item slides from its old place to its new one instead of jumping. */
function useSlidingList(order: string) {
  const listRef = useRef<HTMLOListElement>(null);
  const oldTops = useRef<Map<string, number>>(null);

  useLayoutEffect(() => {
    const items = [...(listRef.current?.children ?? [])] as HTMLElement[];
    const tops = new Map(items.map((item) => [item.dataset.line!, item.offsetTop]));
    const isFirstRender = !oldTops.current;
    if (!isFirstRender && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const item of items) {
        const oldTop = oldTops.current!.get(item.dataset.line!);
        const from =
          oldTop === undefined ? { opacity: 0 } : { transform: `translateY(${oldTop - item.offsetTop}px)` };
        item.animate([from, {}], { duration: 350, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
      }
    }
    oldTops.current = tops;
  }, [order]);

  return listRef;
}

/** Interests on the left, the best three mentors on the right, and a line for everything they share. */
export function MatchBoard({ picked, onToggle, matches, chosenId, onChoose }: MatchBoardProps) {
  const listRef = useSlidingList(matches.map((m) => m.mentor.id).join());
  const best = matches[0];
  const pairs = useMemo(
    () =>
      matches.flatMap(({ mentor, shared }) =>
        shared.map((interest) => ({ from: interest, to: mentor.id, strong: mentor.id === chosenId })),
      ),
    [matches, chosenId],
  );

  return (
    <div className="relative grid grid-cols-[6.75rem_minmax(0,1fr)] gap-x-10 md:grid-cols-[11rem_minmax(0,30rem)] md:justify-between">
      <MatchLines pairs={pairs} draw />

      <div role="group" aria-labelledby="demo-interests">
        <h2 id="demo-interests" className="mb-3 font-body text-base font-medium tracking-normal">
          Your interests
        </h2>
        <ul className="space-y-2">
          {INTERESTS.map((interest) => {
            const isPicked = picked.includes(interest);
            return (
              <li key={interest}>
                <button
                  type="button"
                  data-line={interest}
                  aria-pressed={isPicked}
                  onClick={() => onToggle(interest)}
                  className={`relative flex h-11 w-full items-center rounded-control border border-white px-3 font-medium transition-colors duration-150 md:px-4 ${isPicked ? 'bg-white text-primary hover:bg-primary-soft' : 'hover:bg-primary-hover'}`}
                >
                  {interest}
                  <Dot side="right" filled={isPicked} />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div>
        <h2 id="demo-mentors" className="mb-3 font-body text-base font-medium tracking-normal">
          Mentors who match
        </h2>
        {/* Read aloud when a pick changes the ranking. Sighted users see the list move. */}
        <p role="status" className={best ? 'sr-only' : ''}>
          {best
            ? `Top match: ${best.mentor.name}. You share ${inWords(best.shared)}.`
            : 'Pick at least one interest to see who matches.'}
        </p>
        <ol ref={listRef} aria-labelledby="demo-mentors" className="space-y-3">
          {matches.map(({ mentor, shared }, i) => {
            const isChosen = mentor.id === chosenId;
            return (
              <li key={mentor.id} data-line={mentor.id} className="relative">
                <button
                  type="button"
                  aria-pressed={isChosen}
                  onClick={() => onChoose(mentor.id)}
                  className={`block w-full rounded-card border border-white px-4 py-3 text-left transition-colors duration-150 md:px-5 ${isChosen ? 'bg-white text-ink' : 'bg-primary hover:bg-primary-hover'}`}
                >
                  <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
                    <span className="font-heading text-xl font-semibold tracking-tight">{mentor.name}</span>
                    {i === 0 && <Badge>Top match</Badge>}
                  </span>
                  <span className="mt-0.5 block text-sm">{mentor.job}</span>
                  <span className={`mt-1.5 block text-sm ${isChosen ? 'text-primary' : ''}`}>
                    You share {inWords(shared)}. Free {mentor.freeDay}.
                  </span>
                </button>
                <Dot side="left" filled={isChosen} />
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
