import { ConfirmButton } from '../../components/ConfirmButton';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { Button } from '../../components/ui/Button';
import { Status } from '../../components/ui/Status';
import { AdminPage } from '../../features/admin/AdminPage';
import { useAdminFlags } from '../../lib/data';
import { showTime } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';

/** Starter for TASK-041: reports from users, newest first. */
export function AdminFlags() {
  const flags = [...useAdminFlags().rows].sort((a, b) => b.createdAt.toDate().getTime() - a.createdAt.toDate().getTime());
  const open = flags.filter((flag) => flag.status.tag === 'Open');
  const closed = flags.filter((flag) => flag.status.tag !== 'Open');
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <AdminPage title="Flags">
      {open.length === 0 && <EmptyState>Nothing to look at. New reports show up here right away.</EmptyState>}
      <ul aria-live="polite" className="divide-y divide-line">
        {open.map((flag) => (
          <li key={flag.id} className="flex flex-wrap items-start justify-between gap-x-8 gap-y-3 py-5">
            <div className="max-w-prose">
              <h2 className="text-lg">
                {/* TODO TASK-041: show what was reported, using targetKind and targetId. */}
                {flag.targetKind.tag === 'User' ? `Profile of ${nameOf(flag.targetId)}` : `${flag.targetKind.tag} ${flag.targetId}`}
              </h2>
              <p className="wrap-anywhere">{flag.reason}</p>
              <p className="text-sm text-muted">
                From {nameOf(flag.reporterId)}, {showTime(flag.createdAt)}
              </p>
            </div>
            <div className="flex gap-2">
              {/* TODO TASK-041: adminResolveFlag({ flagId: flag.id, status: { tag: 'Resolved' } }), or 'Dismissed'. */}
              <Button size="sm" onClick={() => unfinished('admin_resolve_flag')}>
                Mark resolved
              </Button>
              <ConfirmButton
                action="Dismiss"
                question="Dismiss this report?"
                onConfirm={() => unfinished('admin_resolve_flag')}
              >
                <p>Use this when nothing is wrong. It stays in the audit log.</p>
              </ConfirmButton>
            </div>
          </li>
        ))}
      </ul>
      {closed.length > 0 && (
        <Section title="Finished">
          <ul className="divide-y divide-line">
            {closed.map((flag) => (
              <li key={flag.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <p>{flag.reason}</p>
                <Status look={flag.status.tag === 'Resolved' ? 'good' : 'over'}>{flag.status.tag}</Status>
              </li>
            ))}
          </ul>
        </Section>
      )}
    </AdminPage>
  );
}
