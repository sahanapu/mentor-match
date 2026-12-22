import { useSpacetimeDB } from 'spacetimedb/react';

/** Placeholder that proves the connection works. TASK-007 replaces it with the real shell. */
export function App() {
  const { isActive } = useSpacetimeDB();
  return (
    <main>
      <h1>MentorshipMatch</h1>
      <p role="status">{isActive ? 'Connected' : 'Reconnecting...'}</p>
    </main>
  );
}
