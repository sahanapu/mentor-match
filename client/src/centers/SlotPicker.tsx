/** A mentor's open times, grouped by day. */
import { useState } from "react";
import type { AvailabilitySlot } from "../module_bindings/types";
import { showClock, showDate } from "../lib/time";

const FIRST_DAYS = 5;

export function SlotPicker({
  slots,
  picked,
  pick,
}: {
  /** Soonest first. */
  slots: AvailabilitySlot[];
  picked?: bigint;
  pick: (id: bigint) => void;
}) {
  const [all, setAll] = useState(false);
  const days = new Map<string, AvailabilitySlot[]>();
  for (const slot of slots) {
    const day = showDate(slot.startsAt);
    days.set(day, [...(days.get(day) ?? []), slot]);
  }
  const shown = [...days].slice(0, all ? undefined : FIRST_DAYS);
  const hidden = days.size - shown.length;
  return (
    <div className="days">
      {shown.map(([day, times]) => (
        <div key={day} role="group" aria-label={day}>
          <small>{day}</small>
          <div className="choices">
            {times.map((slot) => (
              <button
                type="button"
                key={String(slot.id)}
                aria-pressed={slot.id === picked}
                className={slot.id === picked ? "dark" : ""}
                onClick={() => pick(slot.id)}
              >
                {showClock(slot.startsAt)} to {showClock(slot.endsAt)}
              </button>
            ))}
          </div>
        </div>
      ))}
      {hidden > 0 && (
        <button type="button" className="quiet" onClick={() => setAll(true)}>
          Show {hidden} more {hidden === 1 ? "day" : "days"}
        </button>
      )}
    </div>
  );
}
