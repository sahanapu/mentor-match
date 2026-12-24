import type { ReactNode } from 'react';
import { NavLink } from 'react-router';
import { DataGate } from '../../components/DataGate';
import { EmptyState } from '../../components/EmptyState';
import { Page } from '../../components/Page';
import { useMe } from '../../lib/useMe';

const TABS = [
  ['users', 'Users'],
  ['flags', 'Flags'],
  ['content', 'Content'],
  ['reports', 'Reports'],
  ['tracks', 'Edit tracks'],
  ['audit-log', 'Audit log'],
];

/**
 * The frame for every admin screen. The message for other people is only a courtesy: the server
 * sends them no admin rows and refuses every admin action. TASK-013 adds the real 403 page.
 */
export function AdminPage({ title, children }: { title: string; children: ReactNode }) {
  const { account, isReady } = useMe();
  return (
    <Page title={title}>
      <DataGate isReady={isReady} what="this page">
        {account?.role.tag !== 'Admin' ? (
          <EmptyState>Only admins can open this page.</EmptyState>
        ) : (
          <>
            <nav aria-label="Admin" className="mt-6 flex gap-1 overflow-x-auto border-b border-line">
              {TABS.map(([path, name]) => (
                <NavLink
                  key={path}
                  to={`/admin/${path}`}
                  className="flex h-11 shrink-0 items-center border-b-3 border-transparent px-3 transition-colors duration-150 hover:text-primary aria-[current=page]:border-primary aria-[current=page]:font-medium aria-[current=page]:text-primary"
                >
                  {name}
                </NavLink>
              ))}
            </nav>
            <div className="mt-8">{children}</div>
          </>
        )}
      </DataGate>
    </Page>
  );
}
