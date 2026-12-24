import { useSpacetimeDB } from 'spacetimedb/react';
import { roles, viewAs, VIEW_AS_KEY } from '../fixtures';

/** Development only, with no server running: says the data is made up and switches whose it is. */
export function DevBar() {
  const { isActive } = useSpacetimeDB();
  if (isActive) return null;

  return (
    <aside aria-label="Made-up data" className="fixed bottom-3 left-3 z-40">
      <label className="flex items-center gap-2 rounded-control border border-line-strong bg-white py-1 pr-1 pl-3 text-sm shadow-lg">
        Made-up data. View as
        <select
          value={viewAs}
          onChange={(event) => {
            sessionStorage.setItem(VIEW_AS_KEY, event.target.value);
            window.location.reload();
          }}
          className="h-9 rounded-md bg-surface px-1 font-medium"
        >
          {roles.map((role) => (
            <option key={role}>{role}</option>
          ))}
        </select>
      </label>
    </aside>
  );
}
