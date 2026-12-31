import { useLive } from "../lib/live";

/** Shown on every page while the connection is down. The SDK keeps retrying on its own. */
export function Offline() {
  const { me, isActive, connectionError } = useLive();
  if (isActive || !(me || connectionError)) return null;
  return (
    <p className="offline" role="status">
      You're offline. Reconnecting…
    </p>
  );
}
