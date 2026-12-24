import { useState } from 'react';
import { EmptyState } from '../../components/EmptyState';
import { Input } from '../../components/ui/Input';
import { Table } from '../../components/ui/Table';
import { AdminPage } from '../../features/admin/AdminPage';
import { useAdminAudit } from '../../lib/data';
import { showTime } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { matchesSearch } from '../../lib/words';

/** Starter for TASK-041: every admin action, newest first. Nobody can change this list. */
export function AdminAuditLog() {
  const entries = useAdminAudit().rows;
  const [search, setSearch] = useState('');
  const nameOf = useNames();
  const shown = entries
    .map((entry) => ({ ...entry, who: entry.adminId === undefined ? 'The site' : nameOf(entry.adminId) }))
    .filter((entry) => matchesSearch(`${entry.who} ${entry.action} ${entry.targetKind.tag} ${entry.detail}`, search))
    .sort((a, b) => b.at.toDate().getTime() - a.at.toDate().getTime());

  return (
    <AdminPage title="Audit log">
      {entries.length === 0 ? (
        <EmptyState>Nothing here yet. Every admin action gets a line.</EmptyState>
      ) : (
        <>
          <Input
            type="search"
            label="Search"
            placeholder="Person, action or detail"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            className="mb-6 max-w-sm"
          />
          <Table
            caption="Audit log"
            columns={['When', 'Who', 'Action', 'On', 'Detail']}
            rows={shown.map((entry) => ({
              key: String(entry.id),
              cells: [
                showTime(entry.at),
                entry.who,
                <span className="block first-letter:uppercase">{entry.action.replaceAll('_', ' ')}</span>,
                `${entry.targetKind.tag} ${entry.targetId}`,
                entry.detail,
              ],
            }))}
          />
        </>
      )}
    </AdminPage>
  );
}
