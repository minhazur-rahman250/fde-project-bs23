import { Link } from 'react-router';
import { Page } from '../components/Page';
import { Button } from '../components/parts';
import { firstPage } from '../session/pages';
import { useSessionState, useUser } from '../session/session';

/** Not allowed, or not found (WEB-5). */
export function MessagePage({ title }: { title: string }) {
  const first = firstPage(useUser().role);
  return (
    <Page title={title}>
      <p>
        <Link to={first}>Go to {first === '/approvals' ? 'Approvals' : 'My requests'}</Link>
      </p>
    </Page>
  );
}

/** Shown instead of a page that failed unexpectedly, never a blank screen (NFR-WEB-18). */
export function FaultPage() {
  const { session } = useSessionState();
  const text = 'Something went wrong on this page.';
  const reload = <Button onClick={() => window.location.reload()}>Reload</Button>;
  return session ? (
    <Page title={text}>
      <div>{reload}</div>
    </Page>
  ) : (
    <main>
      <h1>{text}</h1>
      {reload}
    </main>
  );
}
