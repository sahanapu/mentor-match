import { useState } from 'react';
import { Link } from 'react-router';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Input } from '../../components/ui/Input';
import { Status } from '../../components/ui/Status';
import { Table } from '../../components/ui/Table';
import { AdminPage } from '../../features/admin/AdminPage';
import { useAdminUsers } from '../../lib/data';
import { showDay } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import { matchesSearch } from '../../lib/words';

const ROLES = ['Student', 'Mentor', 'Company', 'Admin'];

/** Starter for TASK-041: find a person, change their role, suspend or restore them. */
export function AdminUsers() {
  const users = useAdminUsers().rows;
  const [search, setSearch] = useState('');
  const nameOf = useNames();
  const unfinished = useUnfinished();
  const shown = users.filter((user) => matchesSearch(`${nameOf(user.id)} ${user.email} ${user.role.tag}`, search));

  return (
    <AdminPage title="Users">
      <Input
        type="search"
        label="Search"
        placeholder="Name, email or role"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        className="max-w-sm"
      />
      <p role="status" className="mt-4 mb-2 font-medium">
        {shown.length === 1 ? '1 person' : `${shown.length} people`}
      </p>
      <Table
        caption="Users"
        columns={['Name', 'Role', 'Joined', 'Status', 'Action']}
        rows={shown.map((user) => {
          const name = nameOf(user.id);
          const isActive = user.status.tag === 'Active';
          return {
            key: String(user.id),
            cells: [
              <>
                <Link to={`/u/${user.id}`} className="font-medium underline-offset-4 hover:underline">
                  {name}
                </Link>
                <span className="block text-sm text-muted">{user.email}</span>
              </>,
              <select
                aria-label={`Role for ${name}`}
                value={user.role.tag}
                // TODO TASK-041: ask first, then adminSetRole({ userId: user.id, role: { tag: event.target.value } }).
                onChange={() => unfinished('admin_set_role')}
                className="h-9 rounded-control border border-line-strong bg-white px-2"
              >
                {ROLES.map((role) => (
                  <option key={role}>{role}</option>
                ))}
              </select>,
              showDay(user.createdAt),
              <Status look={isActive ? 'good' : 'over'}>{user.status.tag}</Status>,
              <ConfirmButton
                action={isActive ? 'Suspend' : 'Restore'}
                question={isActive ? `Suspend ${name}?` : `Restore ${name}?`}
                // TODO TASK-041: adminSetUserStatus({ userId: user.id, status: { tag: isActive ? 'Suspended' : 'Active' } }).
                onConfirm={() => unfinished('admin_set_user_status')}
              >
                <p>
                  {isActive
                    ? 'They are signed out right away and can’t log in until you restore them.'
                    : 'They can log in again.'}
                </p>
              </ConfirmButton>,
            ],
          };
        })}
      />
    </AdminPage>
  );
}
