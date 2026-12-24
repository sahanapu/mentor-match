import { Link } from 'react-router';
import { EmptyState } from './EmptyState';
import { buttonClass } from './ui/Button';

/** Stands in for a page until its task is done. Delete this file when no page uses it. */
export function NotBuilt() {
  return (
    <EmptyState
      action={
        <Link to="/" className={buttonClass('secondary')}>
          Go to the home page
        </Link>
      }
    >
      This page is not built yet.
    </EmptyState>
  );
}
