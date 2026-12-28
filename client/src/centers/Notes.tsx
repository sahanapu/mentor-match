import { download } from "../lib/calendar";
/** A session's notes. Both people can edit them before, during and after it. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Booking } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { Problem } from "../ui/Problem";

/** The last save wins, so an unsaved edit is never replaced while someone types. */
export function Notes({ booking }: { booking: Booking }) {
  const save = useReducer(reducers.saveNotes);
  const { busy, error, run } = useAction();
  const [draft, setDraft] = useState<string>();
  const text = draft ?? booking.notes;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void run(
          () => save({ bookingId: booking.id, notes: text }),
          () => setDraft(undefined),
        );
      }}
    >
      <label>
        Shared with both participants
        <textarea
          rows={10}
          maxLength={4000}
          disabled={busy}
          value={text}
          placeholder="Questions to ask, next steps, links"
          onChange={(e) => setDraft(e.target.value)}
        />
      </label>
      <Problem text={error} />
      <button disabled={busy || draft === undefined}>
        {draft === undefined && text ? "Notes saved" : "Save notes"}
      </button>
      <button
        type="button"
        disabled={!text.trim()}
        onClick={() =>
          download("session-notes-" + booking.id + ".txt", "text/plain", text)
        }
      >
        Export Notes ↗
      </button>
    </form>
  );
}
