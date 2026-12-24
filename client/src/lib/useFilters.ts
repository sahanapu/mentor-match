import { useEffect, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router';

type Filters = Record<string, string>;

/**
 * Filter choices, copied into the address bar so refresh, Back and shared links keep them.
 * React state is the live copy, because the router updates too late to type into smoothly.
 * Pass a `defaults` object made outside the component; default values stay out of the address.
 */
export function useFilters<T extends Filters>(defaults: T) {
  const [params, setParams] = useSearchParams();
  const { key } = useLocation();
  const navigationType = useNavigationType();

  const read = () =>
    Object.fromEntries(Object.entries(defaults).map(([name, value]) => [name, params.get(name) ?? value])) as T;
  const [filters, setFilters] = useState(read);

  // Following a link to this same page, like "Mentors" in the header, starts it fresh.
  useEffect(() => {
    if (navigationType === 'PUSH') setFilters(read());
  }, [key]);

  function update(changes: Partial<T>) {
    const next = { ...filters, ...changes };
    setFilters(next);
    const changed = Object.entries(next).filter(([name, value]) => value !== defaults[name]);
    setParams(changed as [string, string][], { replace: true, preventScrollReset: true });
  }

  /** How many are in use, not counting the sort order. */
  const activeCount = Object.keys(defaults).filter((name) => name !== 'sort' && filters[name] !== defaults[name]).length;

  return { filters, update, clear: () => update(defaults), activeCount };
}

/** A list of picks is kept in one filter as "robotics,coding". */
export const toList = (joined: string) => joined.split(',').filter(Boolean);
