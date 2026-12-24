import { Link } from 'react-router';
import { EmptyState } from '../components/EmptyState';
import { Page } from '../components/Page';
import { buttonClass } from '../components/ui/Button';

export function NotFound() {
  return (
    <Page title="Page not found">
      <EmptyState
        action={
          <Link to="/" className={buttonClass()}>
            Go to the home page
          </Link>
        }
      >
        There is no page at this address. Check the link for typos, or start from the home page.
      </EmptyState>
    </Page>
  );
}
