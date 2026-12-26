/** Remembers, in this browser, when each chat was last open. Used for the unread dot. */
import { useSyncExternalStore } from "react";

const KEY = "atria.seen";
const listeners = new Set<() => void>();
let text = read();

function read() {
  try {
    return localStorage.getItem(KEY) ?? "{}";
  } catch {
    return "{}"; // Storage is blocked. Dots then last until the page reloads.
  }
}

function parse(): Record<string, number> {
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export function markSeen(chat: bigint, at: number) {
  const seen = parse();
  if ((seen[String(chat)] ?? 0) >= at) return;
  text = JSON.stringify({ ...seen, [String(chat)]: at });
  try {
    localStorage.setItem(KEY, text);
  } catch {
    // Kept in memory instead.
  }
  listeners.forEach((listener) => listener());
}

export function useSeen() {
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => text,
  );
  return parse();
}
