/** Where Google sends people back. The sign-in token is in the part after `#`. */
import "../campus.css";
import { useEffect, useRef, useState } from "react";
import { useSpacetimeDB } from "spacetimedb/react";
import { messageOf } from "../lib/action";
import { finishGoogle, pageBefore } from "../lib/providers";

export function Callback() {
  // Our own connection has to be ready first: it is the one that gets signed in.
  const { isActive } = useSpacetimeDB();
  const [error, setError] = useState("");
  const started = useRef(false);
  useEffect(() => {
    if (!isActive || started.current) return;
    started.current = true;
    const fragment = location.hash;
    // Take the token out of the address, so it isn't left in the browser history.
    history.replaceState(null, "", location.pathname);
    finishGoogle(fragment).then(
      () => location.replace(pageBefore()),
      (cause) => setError(messageOf(cause)),
    );
  }, [isActive]);
  return (
    <main className="callback">
      {error ? (
        <>
          <p role="alert">{error}</p>
          <a href={pageBefore()}>Go back</a>
        </>
      ) : (
        <p role="status">Signing you in…</p>
      )}
    </main>
  );
}
