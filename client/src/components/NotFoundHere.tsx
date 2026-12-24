import { Link } from 'react-router';
import { EmptyState } from './EmptyState';
import { buttonClass } from './ui/Button';

/** For a link to something that was removed, or that this person may not see. */
export function NotFoundHere({ what, to, back }: { what: string; to: string; back: string }) {
  return (
    <EmptyState
      action={
        <Link to={to} className={buttonClass()}>
          {back}
        </Link>
      }
    >
      We can’t find that {what}. It may have been removed, or you may need to log in to see it.
    </EmptyState>
  );
}
