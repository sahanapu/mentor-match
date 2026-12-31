/** Pop-ups for alerts as they come in. */
import { useEffect, useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { asMember, useLive, useNow, type Member } from "../lib/live";
import { notices, type Notice } from "../lib/notices";
import { DAY } from "../lib/time";
import "./activity.css";

/** Alerts that already popped up in this tab. What has been read is on the server. */
const POPPED = "atria.popped";
let popped = new Set<string>();
try {
  popped = new Set(JSON.parse(sessionStorage.getItem(POPPED) ?? "[]"));
} catch {
  // Storage is blocked. Alerts may pop up again on the next page.
}
function remember(ids: string[]) {
  ids.forEach((id) => popped.add(id));
  try {
    sessionStorage.setItem(POPPED, JSON.stringify([...popped]));
  } catch {
    // Kept in memory instead.
  }
}

export function Activity() {
  const live = useLive(),
    member = asMember(live);
  return member && live.ready && live.marksReady && member.profile.onboarded ? (
    <Alerts key={String(member.me.id)} live={member} />
  ) : null;
}
function Alerts({ live }: { live: Member }) {
  const now = useNow(),
    me = live.me.id;
  const markRead = useReducer(reducers.addMarks);
  const [queue, enqueue] = useState<Notice[]>([]);
  const current = queue[0];
  useEffect(() => {
    const fresh = notices(live, now).filter(
      (n) => !n.read && now - n.at < 7 * DAY && !popped.has(me + n.id),
    );
    if (!fresh.length) return;
    remember(fresh.map((n) => me + n.id));
    enqueue((q) => [...fresh.slice(0, 5), ...q]);
  }, [live, now, me]);
  useEffect(() => {
    if (!current) return;
    const timer = setTimeout(() => enqueue((q) => q.slice(1)), 4200);
    return () => clearTimeout(timer);
  }, [current]);
  if (!current) return null;
  return (
    <div className="atria-alerts" role="status">
      <div key={current.id}>
        <a
          href={current.href}
          onClick={() =>
            void markRead({
              kind: { tag: "AlertRead" },
              keys: [current.id],
            }).catch(() => {})
          }
        >
          <strong>{current.title}</strong>
          <span>{current.detail}</span>
        </a>
        <button
          aria-label="Dismiss notification"
          onClick={() => enqueue((q) => q.slice(1))}
        >
          ×
        </button>
      </div>
    </div>
  );
}
