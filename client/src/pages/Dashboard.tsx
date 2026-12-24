import { Navigate, Link } from 'react-router';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { Page } from '../components/Page';
import { buttonClass } from '../components/ui/Button';
import { CompanyDashboard } from '../features/dashboard/CompanyDashboard';
import { MentorDashboard } from '../features/dashboard/MentorDashboard';
import { StudentDashboard } from '../features/dashboard/StudentDashboard';
import { useMe } from '../lib/useMe';

const DASHBOARDS = { Student: StudentDashboard, Mentor: MentorDashboard, Company: CompanyDashboard };

/** One address, a different page for each role. TASK-013 will send signed-out visitors to /login. */
export function Dashboard() {
  const { account, isReady } = useMe();
  if (account?.role.tag === 'Admin') return <Navigate to="/admin/users" replace />;
  const RoleDashboard = account && DASHBOARDS[account.role.tag];

  return (
    <Page title="Dashboard">
      <DataGate isReady={isReady} what="your dashboard">
        {account && RoleDashboard ? (
          <RoleDashboard me={account.id} />
        ) : (
          <EmptyState
            action={
              <Link to="/login" className={buttonClass()}>
                Log in
              </Link>
            }
          >
            Log in to see your requests, sessions and badges.
          </EmptyState>
        )}
      </DataGate>
    </Page>
  );
}
