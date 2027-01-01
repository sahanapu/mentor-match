/** Book one of the mentor's open times. Mentors also open their times here. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { SessionMode } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import { openSlots } from "../lib/people";
import { go, useQuery } from "../lib/query";
import { showTime } from "../lib/time";
import { places } from "../places";
import { Problem } from "../ui/Problem";
import { SlotPicker } from "./SlotPicker";

export function Schedule({
  mentorDashboard = false,
}: {
  mentorDashboard?: boolean;
}) {
  const live = useMember();
  const now = useNow();
  const query = useQuery();
  const book = useReducer(reducers.bookSession);
  const { busy, error, run } = useAction();
  const mentor = live.role === "Mentor";
  const matches = live.requests.filter((r) => r.status.tag === "Accepted");
  const [requestId, setRequestId] = useState(query.id("with"));
  const request = matches.find((r) => r.id === requestId) ?? matches[0];
  const slots = request ? openSlots(live.slots, request.mentorId, now) : [];
  const [slotId, setSlotId] = useState<bigint | undefined>(() =>
    query.id("slot"),
  );
  const slot = slots.find((s) => s.id === slotId);

  const form = request ? (
    <form
      className="pane"
      onSubmit={(e) => {
        e.preventDefault();
        const form = new FormData(e.currentTarget);
        void run(
          () => {
            if (!slot) throw new Error("Choose a time.");
            return book({
              requestId: request.id,
              slotId: slot.id,
              topic: String(form.get("topic")),
              mode: { tag: String(form.get("mode")) as SessionMode["tag"] },
            });
          },
          () =>
            go({
              tab: mentorDashboard ? "meetings" : undefined,
              booked: slotId,
            }),
        );
      }}
    >
      <h2>{mentor ? "Propose a time" : "Schedule a meeting"}</h2>
      <label>
        {mentor ? "Student" : "Your mentor"}
        <select
          value={String(request.id)}
          onChange={(e) => {
            setRequestId(BigInt(e.target.value));
            setSlotId(undefined);
          }}
        >
          {matches.map((r) => (
            <option key={String(r.id)} value={String(r.id)}>
              {live.nameOf(mentor ? r.studentId : r.mentorId)}
            </option>
          ))}
        </select>
      </label>
      <label>
        Agenda
        <input
          name="topic"
          required
          maxLength={150}
          defaultValue={query.get("topic")}
          placeholder="Résumé review"
        />
      </label>
      <label>
        How you'll meet
        <select name="mode">
          <option value="Video">Video call</option>
          <option value="Chat">Text chat</option>
        </select>
      </label>
      <div>
        <b>Open times · your time zone</b>
        {slots.length > 0 && (
          <SlotPicker
            key={String(request.id)}
            reset={() => setSlotId(undefined)}
            now={now}
            slots={slots}
            picked={slotId}
            pick={setSlotId}
          />
        )}
        {!slots.length && (
          <p>
            {mentor ? (
              <>
                You have no open times.{" "}
                <a className="textLink" href="/dashboard?tab=availability">
                  Set your hours
                </a>{" "}
                first.
              </>
            ) : (
              <>
                {live.nameOf(request.mentorId)} has no open times right now.{" "}
                <a
                  className="textLink"
                  href={"/centers/mentorship?with=" + request.id}
                >
                  Send them a message
                </a>{" "}
                to ask for one.
              </>
            )}
          </p>
        )}
      </div>
      <Problem text={error} />
      <button className="dark" disabled={busy || !slot}>
        {busy ? "Booking…" : mentor ? "Propose this time" : "Request meeting"}
        {slot && " · " + showTime(slot.startsAt)}
      </button>
    </form>
  ) : (
    <div className="pane">
      <h2>No mentorships yet</h2>
      <p>
        {mentor
          ? "Accept a student's request, then propose a time here."
          : "Once a mentor accepts your request, you can book their open times here."}
      </p>
      {mentor ? (
        <a className="dark" href="/dashboard?tab=requests">
          See your requests
        </a>
      ) : (
        <a className="dark" href="/centers/mentorship">
          Go to {places[0]}
        </a>
      )}
    </div>
  );
  return <div className="narrow">{form}</div>;
}
