import { useToast } from "../lib/toast";

/** Always on the page, even when empty, or screen readers would miss the first message. */
export function Toast() {
  return (
    <div className="toast" role="status">
      {useToast()}
    </div>
  );
}
