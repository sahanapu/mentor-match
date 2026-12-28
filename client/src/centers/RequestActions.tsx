/** What a student can do with one mentor right now: ask, wait, answer an invite, or book. */
import { useState } from "react";
import { ArrowUpRight, Trophy } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useMember, useNow } from "../lib/live";
import type { Person } from "../lib/people";
import { Go } from "../lib/query";
import { ms } from "../lib/time";
import { say } from "../lib/toast";
import { Modal } from "../ui/Modal";
import { Problem } from "../ui/Problem";
import { RequestForm } from "./RequestForm";
import { latestRequest } from "./requestState";

export function RequestActions({
  person,
  onSchedule,
  showCompetitions = true,
}: {
  person: Person;
  onSchedule?: () => void;
  showCompetitions?: boolean;
}) {
  const live = useMember();
  const now = useNow();
  const respond = useReducer(reducers.respondRequest);
  const withdraw = useReducer(reducers.withdrawRequest);
  const { busy, error, run } = useAction();
  const [asking, setAsking] = useState(false);
  if (live.role !== "Student") return null;
  const request = latestRequest(live, person.id);
  const contests = live.competitions.filter(
    (c) =>
      c.hostId === person.id &&
      c.spots > 0 &&
      c.status.tag === "Open" &&
      ms(c.deadline) > now,
  );
  const answer = (accept: boolean) =>
    void run(
      () => respond({ requestId: request!.id, accept }),
      () =>
        say(accept ? `${person.name} is now your mentor.` : "Invite declined."),
    );
  return (
    <>
      {request?.status.tag === "Accepted" ? (
        <div className="flex">
          {onSchedule ? (
            <button className="dark" onClick={onSchedule}>
              Schedule a meeting <ArrowUpRight />
            </button>
          ) : (
            <a
              className="dark"
              href={"/centers/conferences?tab=schedule&with=" + request.id}
            >
              Schedule a meeting <ArrowUpRight />
            </a>
          )}
          <Go className="textLink" to={{ with: request.id }}>
            Open mentorship
          </Go>
        </div>
      ) : request?.status.tag === "Invited" ? (
        <div className="flex">
          <button className="dark" disabled={busy} onClick={() => answer(true)}>
            Accept invite
          </button>
          <button disabled={busy} onClick={() => answer(false)}>
            Decline
          </button>
        </div>
      ) : request?.status.tag === "Pending" ? (
        <button
          disabled={busy}
          onClick={() =>
            void run(
              () => withdraw({ requestId: request.id }),
              () => say("Request withdrawn."),
            )
          }
        >
          Pending · Withdraw
        </button>
      ) : person.full ? (
        <p>{person.name} isn't taking requests right now.</p>
      ) : (
        <button className="dark" onClick={() => setAsking(true)}>
          {request?.status.tag === "Declined" || request?.status.tag === "Ended"
            ? "Ask again"
            : "Request mentorship"}{" "}
          <ArrowUpRight />
        </button>
      )}
      <Problem text={error} />
      {showCompetitions && !request &&
        contests.map((c) => (
          <a
            className="textLink flex"
            key={String(c.id)}
            href={"/centers/competitions?item=" + c.id}
          >
            <Trophy /> Win a mentorship spot in {c.title}
          </a>
        ))}
      {asking && (
        <Modal close={() => setAsking(false)}>
          <RequestForm person={person} />
        </Modal>
      )}
    </>
  );
}
