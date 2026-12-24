import type { ReactNode } from 'react';
import { useDataState } from '../lib/useDataState';
import { EmptyState } from './EmptyState';
import { Button } from './ui/Button';

/** Gray bars shaped like rows of text. */
export function SkeletonRows() {
  return (
    <div className="animate-pulse">
      {[0, 1, 2, 3].map((row) => (
        <div key={row} className="border-t border-line py-6">
          <div className="h-6 w-48 rounded bg-line" />
          <div className="mt-3 h-4 w-64 max-w-full rounded bg-line" />
          <div className="mt-3 h-4 w-full max-w-lg rounded bg-line" />
          <div className="mt-4 h-4 w-40 rounded bg-line" />
        </div>
      ))}
    </div>
  );
}

export function LoadFailed({ what }: { what: string }) {
  return (
    <EmptyState action={<Button onClick={() => window.location.reload()}>Try again</Button>}>
      We couldn’t load {what}. Check your internet connection, then try again.
    </EmptyState>
  );
}

/** Shows the loading and failed states, then the children once the rows are here. */
export function DataGate({ isReady, what, children }: { isReady: boolean; what: string; children: ReactNode }) {
  const state = useDataState(isReady);
  if (state === 'failed') return <LoadFailed what={what} />;
  if (state === 'ready') return children;
  return (
    <div className="mt-8">
      <p role="status" className="sr-only">
        Loading {what}...
      </p>
      <SkeletonRows />
    </div>
  );
}
