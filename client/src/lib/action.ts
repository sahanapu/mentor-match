import { useRef, useState } from "react";

/** What the SDK's own errors mean for the person who pressed the button. */
const plain: Record<string, string> = {
  DisconnectedError: "You're offline, so nothing was sent. Try again soon.",
  UnknownCallResultError:
    "The connection dropped. Check if that went through before you try again.",
  InternalError: "Something went wrong. Try again.",
};

/** The message to show a person for anything that was thrown. */
export function messageOf(error: unknown) {
  if (error instanceof Error && error.name in plain) return plain[error.name];
  const text = error instanceof Error ? error.message : String(error);
  return text || "Something went wrong. Try again.";
}

/** Procedures answer `{ ok }` or `{ err }`. Turn an `err` into a thrown error. */
export async function unwrap<T>(answer: Promise<{ ok: T } | { err: string }>) {
  const result = await answer;
  if ("err" in result) throw new Error(result.err);
  return result.ok;
}

/**
 * Runs one server call at a time and keeps its status:
 *
 *   const { busy, error, run } = useAction();
 *   <button disabled={busy} onClick={() => run(() => accept({ requestId }), close)}>
 */
export function useAction() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  async function run(job: () => Promise<unknown>, done?: () => void) {
    // State updates wait for a redraw, so a fast double click needs a ref to stop it.
    if (running.current) return;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      await job();
      done?.();
    } catch (cause) {
      setError(messageOf(cause));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }
  return { busy, error, setError, run };
}
