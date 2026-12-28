import { useId, useState } from "react";
import { ChevronLeft, ChevronRight, Check } from "lucide-react";
import type { AvailabilitySlot } from "../module_bindings/types";
import { ms, showClock } from "../lib/time";
import "./slot-picker.css";

function monthStart(date: Date, offset = 0) {
  return new Date(date.getFullYear(), date.getMonth() + offset, 1);
}

export function SlotPicker({
  slots,
  picked,
  pick,
  now,
  reset,
}: {
  slots: AvailabilitySlot[];
  picked?: bigint;
  pick: (id: bigint) => void;
  now: number;
  reset?: () => void;
}) {
  const timeId = useId();
  const initial = slots.find((s) => s.id === picked) ?? slots[0];
  const [month, move] = useState(() =>
    monthStart(initial ? new Date(ms(initial.startsAt)) : new Date(now)),
  );
  const [choice, select] = useState<bigint | undefined>(initial?.id);
  const end = monthStart(month, 1);
  const days = new Map<number, AvailabilitySlot[]>();
  for (const slot of slots) {
    const date = new Date(ms(slot.startsAt));
    if (date < month || date >= end) continue;
    const day = date.getDate();
    const times = days.get(day) ?? [];
    times.push(slot);
    days.set(day, times);
  }
  const current = slots.find((s) => s.id === choice);
  const active = current ? new Date(ms(current.startsAt)).getDate() : undefined;
  const times = active ? days.get(active) : undefined;
  const next = slots.find((s) => ms(s.startsAt) >= end.getTime());
  function change(date: Date) {
    move(date);
    select(
      slots.find(
        (s) =>
          ms(s.startsAt) >= date.getTime() &&
          ms(s.startsAt) < monthStart(date, 1).getTime(),
      )?.id,
    );
    reset?.();
  }
  const today = new Date(now);
  return (
    <div className="month-picker">
      <div className="month-toolbar">
        <strong aria-live="polite">
          {month.toLocaleDateString(undefined, {
            month: "long",
            year: "numeric",
          })}
        </strong>
        <button
          type="button"
          aria-label="Previous month"
          disabled={month <= monthStart(today)}
          onClick={() => change(monthStart(month, -1))}
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          aria-label="Next month"
          disabled={!next}
          onClick={() => change(end)}
        >
          <ChevronRight />
        </button>
      </div>
      <div className="month-grid">
        {["Mon", "Tue", "Wed", "Thu", "Fri"].map((name) => (
          <small key={name}>{name}</small>
        ))}
        {Array.from(
          {
            length:
              month.getDay() >= 1 && month.getDay() <= 5
                ? month.getDay() - 1
                : 0,
          },
          (_, i) => (
            <i key={i} />
          ),
        )}
        {Array.from(
          { length: new Date(end.getFullYear(), end.getMonth(), 0).getDate() },
          (_, i) => {
            const day = i + 1;
            const options = days.get(day);
            const date = new Date(month.getFullYear(), month.getMonth(), day);
            if ([0, 6].includes(date.getDay())) return null;
            return (
              <button
                type="button"
                key={"day" + day}
                disabled={!options}
                aria-label={
                  date.toDateString() +
                  ", " +
                  (options?.length ?? 0) +
                  " openings"
                }
                aria-pressed={active === day}
                onClick={() => {
                  select(options?.[0].id);
                  reset?.();
                }}
              >
                {day}
              </button>
            );
          },
        )}
      </div>
      {Array.from(days).map(([day, openings]) => {
        const date = new Date(month.getFullYear(), month.getMonth(), day);
        if (![0, 6].includes(date.getDay())) return null;
        return (
          <button
            type="button"
            key={day}
            aria-pressed={active === day}
            onClick={() => {
              select(openings[0].id);
              reset?.();
            }}
          >
            Weekend ·{" "}
            {date.toLocaleDateString(undefined, {
              weekday: "short",
              month: "short",
              day: "numeric",
            })}
          </button>
        );
      })}
      <div className="month-time">
        <label htmlFor={timeId}>Time</label>
        {times ? (
          <select
            id={timeId}
            key={String(choice)}
            value={String(choice)}
            onChange={(e) => {
              select(BigInt(e.target.value));
              reset?.();
            }}
          >
            {times.map((s) => (
              <option key={String(s.id)} value={String(s.id)}>
                {showClock(s.startsAt)} – {showClock(s.endsAt)}
              </option>
            ))}
          </select>
        ) : (
          <span role="status">
            {days.size ? "Choose a date" : "No openings this month"}
          </span>
        )}
      </div>
      <div className="month-footer">
        <button
          type="button"
          onClick={() => {
            move(monthStart(today));
            select(undefined);
            reset?.();
          }}
        >
          Reset
        </button>
        <small>
          {Intl.DateTimeFormat()
            .resolvedOptions()
            .timeZone.replaceAll("_", " ")}
        </small>
        <button
          type="button"
          aria-label="Confirm date and time"
          disabled={!current}
          onClick={() => current && pick(current.id)}
        >
          <Check />
        </button>
      </div>
    </div>
  );
}
