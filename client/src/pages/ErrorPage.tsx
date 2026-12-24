import { EmptyState } from '../components/EmptyState';
import { Page } from '../components/Page';
import { Button } from '../components/ui/Button';

/** Shown inside the normal header and footer when a page crashes, so nobody sees a blank screen. */
export function ErrorPage() {
  return (
    <Page title="This page stopped working">
      <EmptyState action={<Button onClick={() => window.location.reload()}>Reload the page</Button>}>
        Something on this page broke. Reload to try again.
      </EmptyState>
    </Page>
  );
}
