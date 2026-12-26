import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { TargetKind } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { say } from "../lib/toast";
import { Problem } from "./Problem";
import { Sure } from "./Sure";

type Target = { kind: TargetKind["tag"]; id: bigint };

/** "Report" next to anything another person wrote. Admins can delete it right there instead. */
export function Report({ kind, id }: Target) {
  const { role } = useMember();
  if (role !== "Admin") return <SendReport kind={kind} id={id} />;
  return kind === "User" ? (
    <a className="textLink" href={"/admin?tab=people&person=" + id}>
      Manage this account
    </a>
  ) : (
    <DeleteContent kind={kind} id={id} />
  );
}

function DeleteContent({ kind, id }: Target) {
  const remove = useReducer(reducers.adminDeleteContent);
  const { busy, error, run } = useAction();
  return (
    <>
      <Sure
        yes="Yes, delete it"
        warning="This deletes it for everyone. It can't be undone."
        busy={busy}
        go={() =>
          void run(
            () => remove({ targetKind: { tag: kind }, targetId: id }),
            () => say("Deleted."),
          )
        }
      >
        Delete as admin
      </Sure>
      <Problem text={error} />
    </>
  );
}

function SendReport({ kind, id }: Target) {
  const flag = useReducer(reducers.flagContent);
  const { busy, error, run } = useAction();
  const [state, setState] = useState<"closed" | "open" | "sent">("closed");
  if (state === "sent")
    return <small role="status">Reported. Thank you.</small>;
  if (state === "closed")
    return (
      <button type="button" className="quiet" onClick={() => setState("open")}>
        Report
      </button>
    );
  return (
    <form
      className="report"
      onSubmit={(e) => {
        e.preventDefault();
        const reason = String(new FormData(e.currentTarget).get("reason"));
        void run(
          () => flag({ targetKind: { tag: kind }, targetId: id, reason }),
          () => setState("sent"),
        );
      }}
    >
      <label>
        What's wrong with this?
        <input name="reason" required minLength={5} maxLength={500} autoFocus />
      </label>
      <Problem text={error} />
      <div className="flex">
        <button disabled={busy}>Send report</button>
        <button type="button" onClick={() => setState("closed")}>
          Cancel
        </button>
      </div>
    </form>
  );
}
