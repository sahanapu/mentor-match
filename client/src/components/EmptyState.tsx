import type { ReactNode } from 'react';

/** For a screen with nothing to show: one plain sentence, then one next step (PRD section 8). */
export function EmptyState({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mt-8 flex flex-col items-start gap-6 rounded-card bg-surface p-6 sm:flex-row sm:items-center sm:gap-10 sm:p-10">
      {/* The logo's line, not joined up yet. */}
      <svg viewBox="0 0 120 80" aria-hidden="true" className="h-20 w-30 shrink-0 text-primary">
        <path d="M14 16C70 16 50 64 106 64" fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="1 9" strokeLinecap="round" />
        <circle cx="14" cy="16" r="8" fill="currentColor" />
        <circle cx="106" cy="64" r="7" fill="white" stroke="currentColor" strokeWidth="2.5" />
      </svg>
      <div>
        <p className="max-w-prose text-lg">{children}</p>
        {action && <div className="mt-4">{action}</div>}
      </div>
    </div>
  );
}
