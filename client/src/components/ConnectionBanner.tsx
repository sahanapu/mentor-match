import { useEffect, useState } from 'react';
import { useSpacetimeDB } from 'spacetimedb/react';

/** Connecting normally takes well under this, so a healthy page load never shows the banner. */
const GRACE_MS = 1500;

export function ConnectionBanner() {
  const { isActive } = useSpacetimeDB();
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (isActive) {
      setShow(false);
      return;
    }
    const timer = setTimeout(() => setShow(true), GRACE_MS);
    return () => clearTimeout(timer);
  }, [isActive]);

  return (
    <div role="status">
      {show && <p className="bg-warning px-4 py-2 text-center text-white">Reconnecting...</p>}
    </div>
  );
}
