/** What a mentor can do with one student's request right now. */
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { MentorRequest } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Go } from "../lib/query";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";

export function AnswerRequest({ request }: { request: MentorRequest }) {
  const { nameOf } = useMember();
  const respond = useReducer(reducers.respondRequest);
  const { busy, error, run } = useAction();
  const name = nameOf(request.studentId);
  const answer = (accept: boolean) =>
    void run(
      () => respond({ requestId: request.id, accept }),
      () => say(accept ? `You're now mentoring ${name}.` : "Request declined."),
    );
  const status = request.status.tag;
  return (
    <>
      {status === "Pending" && (
        <div className="flex">
          <button className="dark" disabled={busy} onClick={() => answer(true)}>
            Accept
          </button>
          <button disabled={busy} onClick={() => answer(false)}>
            Decline
          </button>
        </div>
      )}
      {status === "Invited" && (
        <p>You invited them. Waiting for their answer.</p>
      )}
      {status === "Accepted" && (
        <div className="flex">
          <a
            className="dark"
            href={"/centers/conferences?tab=schedule&with=" + request.id}
          >
            Propose a time
          </a>
          <Go className="textLink" to={{ with: request.id }}>
            Open mentorship
          </Go>
        </div>
      )}
      <Problem text={error} />
    </>
  );
}
