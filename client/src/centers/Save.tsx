import { Bookmark } from "lucide-react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { Person } from "../lib/people";

/** The bookmark on a mentor or professor. */
export function Save({ person }: { person: Person }) {
  const setSaved = useReducer(reducers.setSaved);
  return (
    <button
      className="save"
      aria-label={"Save " + person.name}
      aria-pressed={person.saved}
      onClick={() =>
        void setSaved({
          kind: { tag: person.kind },
          targetId: person.id,
          saved: !person.saved,
        }).catch(console.error)
      }
    >
      <Bookmark fill={person.saved ? "currentColor" : "none"} />
    </button>
  );
}
