/**
 * A short message at the bottom of the page, such as "Request sent."
 *
 *   void run(() => send(…), () => say("Request sent."));
 */
import { useSyncExternalStore } from "react";

const SHOWN_FOR = 5000;
let message = "";
let timer: ReturnType<typeof setTimeout> | undefined;
const listeners = new Set<() => void>();

function set(text: string) {
  message = text;
  listeners.forEach((listener) => listener());
}

export function say(text: string) {
  set(text);
  clearTimeout(timer);
  timer = setTimeout(() => set(""), SHOWN_FOR);
}

export const useToast = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    () => message,
  );
