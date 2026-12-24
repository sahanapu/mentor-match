import { ChevronDown } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { useDataState } from '../lib/useDataState';
import { LoadFailed, SkeletonRows } from './DataGate';
import { EmptyState } from './EmptyState';
import { Page } from './Page';
import { Button } from './ui/Button';

type ListPageProps = {
  title: string;
  intro: string;
  /** A button under the intro, such as "Post an externship". */
  action?: ReactNode;
  /** One and many: ['mentor', 'mentors']. */
  noun: [string, string];
  isReady: boolean;
  /** The search box, which stays visible on phones. */
  search: ReactNode;
  /** The other filters, which fold away behind a button on phones. */
  filters: ReactNode;
  activeCount: number;
  onClear: () => void;
  /** Shown when there is nothing to list even without filters. */
  empty: ReactNode;
  /** How many exist before filtering. */
  total: number;
  rows: ReactNode[];
};

/** The frame for a page of things to browse: filters on the left, rows on the right, and all four states. */
export function ListPage(props: ListPageProps) {
  const { title, intro, action, noun, isReady, search, filters, activeCount, onClear, empty, total, rows } = props;
  const state = useDataState(isReady);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const isFilteredOut = state === 'ready' && total > 0 && rows.length === 0;

  const summary = {
    loading: `Loading ${noun[1]}...`,
    failed: '',
    ready: total === 0 ? '' : `${rows.length} ${noun[rows.length === 1 ? 0 : 1]}`,
  }[state];

  return (
    <Page title={title}>
      <p className="mt-3 max-w-prose text-lg text-muted">{intro}</p>
      {action && <div className="mt-5">{action}</div>}

      <div className="mt-8 grid gap-x-12 gap-y-6 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <search aria-label={`Filter ${noun[1]}`} className="self-start">
          {search}
          <button
            type="button"
            aria-expanded={filtersOpen}
            aria-controls="list-filters"
            onClick={() => setFiltersOpen(!filtersOpen)}
            className="mt-2 flex h-11 items-center gap-2 rounded-control font-medium text-primary lg:hidden"
          >
            {activeCount > 0 ? `Filters (${activeCount} on)` : 'Filters'}
            <ChevronDown
              aria-hidden="true"
              className={`size-5 transition-transform duration-150 ${filtersOpen ? 'rotate-180' : ''}`}
            />
          </button>
          <div id="list-filters" className={`${filtersOpen ? 'block' : 'hidden'} mt-3 space-y-5 lg:mt-6 lg:block`}>
            {filters}
          </div>
        </search>

        <div>
          <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 pb-2">
            <p role="status" className="font-medium">
              {summary}
            </p>
            {activeCount > 0 && !isFilteredOut && (
              <Button variant="ghost" size="sm" onClick={onClear}>
                Clear filters
              </Button>
            )}
          </div>

          {state === 'loading' && <SkeletonRows />}
          {state === 'failed' && <LoadFailed what={noun[1]} />}
          {state === 'ready' && total === 0 && empty}
          {isFilteredOut && (
            <EmptyState action={<Button onClick={onClear}>Clear filters</Button>}>
              No {noun[1]} fit all of those filters. Try fewer of them, or a different search.
            </EmptyState>
          )}
          {rows.length > 0 && <ul className="border-b border-line">{rows}</ul>}
        </div>
      </div>
    </Page>
  );
}
