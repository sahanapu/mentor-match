import { EmptyState } from '../../components/EmptyState';
import { Facts } from '../../components/Facts';
import { Section } from '../../components/Section';
import { Table } from '../../components/ui/Table';
import { AdminPage } from '../../features/admin/AdminPage';
import { useAdminReports } from '../../lib/data';
import { showDay } from '../../lib/time';

const ROLES = ['Student', 'Mentor', 'Company'] as const;

/**
 * Starter for TASK-042: the live numbers and a table. Still to write: the charts, with recharts
 * (cite it). Keep the table under them, so the numbers can be read without seeing the chart.
 */
export function AdminReports() {
  const report = useAdminReports().rows[0];
  const weeks = [...new Set(report?.signups.map((row) => row.weekStart.toDate().getTime()))].sort((a, b) => a - b);

  return (
    <AdminPage title="Reports">
      {!report ? (
        <EmptyState>No numbers yet. They fill in as people sign up and send requests.</EmptyState>
      ) : (
        <>
          <Facts
            className=""
            facts={[
              ['Requests sent', report.requestsSent.toLocaleString()],
              ['Requests accepted', report.requestsAccepted.toLocaleString()],
              ['Sessions finished', report.sessionsCompleted.toLocaleString()],
              ['Average rating', report.avgRatingX10 === 0 ? 'None yet' : `${(report.avgRatingX10 / 10).toFixed(1)} of 5`],
              ['Open flags', report.openFlags.toLocaleString()],
            ]}
          />
          <Section title="Sign-ups each week">
            {/* TODO TASK-042: chart these rows here. */}
            <Table
              caption="Sign-ups each week by role"
              columns={['Week of', 'Students', 'Mentors', 'Companies']}
              rows={weeks.map((week) => {
                const rows = report.signups.filter((row) => row.weekStart.toDate().getTime() === week);
                return {
                  key: String(week),
                  cells: [
                    showDay(rows[0].weekStart),
                    ...ROLES.map((role) => rows.find((row) => row.role.tag === role)?.count ?? 0),
                  ],
                };
              })}
            />
          </Section>
        </>
      )}
    </AdminPage>
  );
}
