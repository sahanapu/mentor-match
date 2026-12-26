/** A button that asks once more before it does something that can't be undone. */
import { useState, type ReactNode } from "react";

export function Sure({
  children,
  yes,
  warning,
  busy,
  go,
}: {
  children: ReactNode;
  /** The second button, like "Yes, delete it". */
  yes: string;
  /** What will be lost. */
  warning?: string;
  busy: boolean;
  go: () => void;
}) {
  const [asked, ask] = useState(false);
  if (!asked)
    return (
      <button type="button" disabled={busy} onClick={() => ask(true)}>
        {children}
      </button>
    );
  return (
    <div className="sure" role="group" aria-label="Are you sure?">
      {warning && <small role="status">{warning}</small>}
      <div className="flex">
        <button type="button" className="dark" disabled={busy} onClick={go}>
          {yes}
        </button>
        {/* The keyboard lands here, so pressing Enter twice deletes nothing. */}
        <button type="button" autoFocus onClick={() => ask(false)}>
          Cancel
        </button>
      </div>
    </div>
  );
}
