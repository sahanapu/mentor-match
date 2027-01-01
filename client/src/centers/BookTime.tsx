/** A mentor's open times, and the form that asks for one of them. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import type { Person } from "../lib/people";
import { ms } from "../lib/time";
import { Problem } from "../ui/Problem";
import { latestRequest } from "./requestState";
import { SlotPicker } from "./SlotPicker";

export function BookTime({ person, now }: { person: Person; now: number }) {
  const live = useMember();
  const request = latestRequest(live, person.id);
  const [chosen, choose] = useState<Date>();
  const [topic, setTopic] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [mode, setMode] = useState<"Video" | "Chat">("Video");
  const book = useReducer(reducers.bookSession);
  const { busy, error, run } = useAction();
  const slot = person.slots.find((s) => ms(s.startsAt) === chosen?.getTime());
  return (
    <section className="mp-availability" id="availability">
      <h2>Availability</h2>
      {person.slots.length ? (
        <SlotPicker
          slots={person.slots}
          now={now}
          picked={slot?.id}
          reset={() => {
            choose(undefined);
            setConfirmed(false);
          }}
          pick={(id) => {
            const opening = person.slots.find((s) => s.id === id);
            if (opening) {
              choose(new Date(ms(opening.startsAt)));
              setConfirmed(false);
            }
          }}
        />
      ) : (
        <p>No open times right now.</p>
      )}
      {chosen && (
        <div className="mp-session-details">
          <h3>Meeting details</h3>
          <p>
            {chosen.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}{" "}
            · {person.mode}
          </p>
          {confirmed ? (
            <>
              <p role="status">
                Meeting requested. You’ll be notified when the mentor approves.
              </p>
              <a className="dark" href="/centers/conferences?tab=requests">
                View meeting request
              </a>
            </>
          ) : !slot ? (
            <p>This opening is no longer available.</p>
          ) : live.role === "Student" ? (
            <form
              onSubmit={(event) => {
                event.preventDefault();
                void run(
                  () =>
                    book({
                      requestId:
                        request?.status.tag === "Accepted" ? request.id : 0n,
                      slotId: slot.id,
                      topic: topic.trim() || "Mentorship session",
                      mode: { tag: mode },
                    }),
                  () => setConfirmed(true),
                );
              }}
            >
              <label>
                Anything you’d like to discuss? (optional)
                <textarea
                  rows={3}
                  placeholder="Share a question, goal, or project you’d like help with"
                  maxLength={150}
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
              </label>
              <label>
                How you’ll meet
                <select
                  value={mode}
                  onChange={(event) =>
                    setMode(event.target.value === "Chat" ? "Chat" : "Video")
                  }
                >
                  <option value="Video">Video call</option>
                  <option value="Chat">Text chat</option>
                </select>
              </label>
              <Problem text={error} />
              <button className="dark" disabled={busy}>
                {busy ? "Booking…" : "Request meeting"}
              </button>
            </form>
          ) : (
            <p>Student accounts can request this time.</p>
          )}
        </div>
      )}
    </section>
  );
}
