import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { Button } from '../../components/ui/Button';
import { daysFromToday } from '../../lib/time';
import type { AvailabilitySlot } from '../../module_bindings/types';

const weekday = new Intl.DateTimeFormat('en-US', { weekday: 'short' });
const monthDay = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' });

type WeekSlotsProps = {
  /** Soonest first. */
  slots: readonly AvailabilitySlot[];
  /** What to draw for one time: a button to pick it, or to remove it. */
  children: (slot: AvailabilitySlot) => ReactNode;
};

/** Seven days starting today, with buttons to move by a week. Days sit side by side, or stack on phones. */
export function WeekSlots({ slots, children }: WeekSlotsProps) {
  const [chosenWeek, setChosenWeek] = useState<number>();
  // Start on the week that has the first open time, so nobody lands on an empty one.
  const week = chosenWeek ?? (slots[0] ? Math.max(0, Math.floor(daysFromToday(slots[0].startsAt) / 7)) : 0);

  const today = new Date();
  const days = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const offset = week * 7 + i;
    return {
      date: new Date(today.getFullYear(), today.getMonth(), today.getDate() + offset),
      slots: slots.filter((slot) => daysFromToday(slot.startsAt) === offset),
    };
  });
  const isEmpty = days.every((day) => day.slots.length === 0);

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <p aria-live="polite" className="font-medium">
          {monthDay.format(days[0].date)} to {monthDay.format(days[6].date)}
        </p>
        <div className="flex gap-2">
          <Button variant="secondary" size="sm" disabled={week === 0} onClick={() => setChosenWeek(week - 1)}>
            <ChevronLeft aria-hidden="true" className="size-4" />
            <span className="sr-only">Week before</span>
          </Button>
          <Button variant="secondary" size="sm" onClick={() => setChosenWeek(week + 1)}>
            <ChevronRight aria-hidden="true" className="size-4" />
            <span className="sr-only">Week after</span>
          </Button>
        </div>
      </div>

      <ol className="mt-3 divide-y divide-line border-y border-line md:grid md:grid-cols-7 md:divide-x md:divide-y-0">
        {days.map(({ date, slots: times }) => (
          <li key={date.toISOString()} className={`py-3 md:min-h-40 md:px-1.5 ${times.length === 0 ? 'max-md:hidden' : ''}`}>
            <p className="text-sm text-muted">
              {weekday.format(date)} <span className="font-medium text-ink">{date.getDate()}</span>
            </p>
            <ul className="mt-2 flex flex-wrap gap-2 md:flex-col">
              {times.map((slot) => (
                <li key={slot.id}>{children(slot)}</li>
              ))}
            </ul>
          </li>
        ))}
      </ol>
      {isEmpty && <p className="mt-3 text-muted">No times this week.</p>}
    </div>
  );
}
