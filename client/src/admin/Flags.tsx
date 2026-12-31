/** Things members reported. The copy was taken when it was reported, so edits can't hide it. */
import { useReducer, useTable } from "spacetimedb/react";
import { reducers, tables } from "../module_bindings";
import type { Flag } from "../module_bindings/types";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { showTime } from "../lib/time";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Sure } from "../ui/Sure";

export function Flags() {
  const [flags] = useTable(tables.adminFlags);
  const rows = [...flags].sort(
    (a, b) =>
      +(b.status.tag === "Open") - +(a.status.tag === "Open") ||
      Number(b.id - a.id),
  );
  return (
    <div className="grid">
      {rows.map((flag) => (
        <Card key={String(flag.id)} flag={flag} />
      ))}
      {!rows.length && (
        <div className="empty pane">Nothing has been reported.</div>
      )}
    </div>
  );
}

function Card({ flag }: { flag: Flag }) {
  const { nameOf } = useMember();
  const resolve = useReducer(reducers.adminResolveFlag);
  const remove = useReducer(reducers.adminDeleteContent);
  const { busy, error, run } = useAction();
  const open = flag.status.tag === "Open";
  const person = flag.targetKind.tag === "User";
  const settle = (tag: "Resolved" | "Dismissed") =>
    resolve({ flagId: flag.id, status: { tag } });
  return (
    <div className="pane">
      <small>
        {flag.targetKind.tag.replace("ResumeReview", "Résumé review")} ·{" "}
        {showTime(flag.createdAt)}
      </small>
      <b>{flag.reason}</b>
      <p className="quoted">{flag.snapshot}</p>
      <small>
        {flag.authorId !== undefined && !person && (
          <>
            Written by <PersonLink id={flag.authorId} /> ·{" "}
          </>
        )}
        Reported by <PersonLink id={flag.reporterId} />
      </small>
      {open ? (
        <div className="flex">
          {!person && (
            <Sure
              yes="Yes, delete it"
              busy={busy}
              go={() =>
                void run(() =>
                  remove({
                    targetKind: flag.targetKind,
                    targetId: flag.targetId,
                  }),
                )
              }
            >
              Delete it
            </Sure>
          )}
          {flag.authorId !== undefined && (
            <a
              className="textLink"
              href={"/admin?tab=people&person=" + flag.authorId}
            >
              Manage their account
            </a>
          )}
          <button
            disabled={busy}
            onClick={() => void run(() => settle("Resolved"))}
          >
            Mark handled
          </button>
          <button
            disabled={busy}
            onClick={() => void run(() => settle("Dismissed"))}
          >
            It's fine
          </button>
        </div>
      ) : (
        <small>
          {flag.status.tag}
          {flag.resolvedBy !== undefined && " by " + nameOf(flag.resolvedBy)}
        </small>
      )}
      <Problem text={error} />
    </div>
  );
}
