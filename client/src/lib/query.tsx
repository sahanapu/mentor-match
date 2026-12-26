/**
 * Keeps the open tab and item in the address, so Back, reload and shared links all work:
 *
 *   const query = useQuery();
 *   query.get("tab");
 *   <Go to={{ item: mentor.id }}>View profile</Go>
 */
import { useSyncExternalStore, type AnchorHTMLAttributes } from "react";

type Values = Record<string, string | bigint | undefined>;
const listeners = new Set<() => void>();

const hrefFor = (values: Values) => {
  const query = new URLSearchParams();
  for (const [name, value] of Object.entries(values))
    if (value !== undefined && value !== "") query.set(name, String(value));
  return location.pathname + (query.size ? "?" + query : "");
};

/** Change the address without loading the page again. */
export function go(values: Values) {
  history.pushState(null, "", hrefFor(values));
  listeners.forEach((listener) => listener());
  scrollTo(0, 0);
}

export function useQuery() {
  const search = useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      window.addEventListener("popstate", listener);
      return () => {
        listeners.delete(listener);
        window.removeEventListener("popstate", listener);
      };
    },
    () => location.search,
  );
  const query = new URLSearchParams(search);
  return {
    get: (name: string) => query.get(name) ?? "",
    /** An id from the address, or undefined when it is missing or not a number. */
    id(name: string) {
      const text = query.get(name) ?? "";
      return /^\d{1,19}$/.test(text) ? BigInt(text) : undefined;
    },
  };
}

/** A normal link that stays on the page. Opening it in a new tab still works. */
export function Go({
  to,
  ...props
}: { to: Values } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return (
    <a
      {...props}
      href={hrefFor(to)}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        go(to);
      }}
    />
  );
}
