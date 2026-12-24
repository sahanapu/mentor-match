import type { ReactNode } from 'react';

const TONES = { accent: 'bg-accent', success: 'bg-success' };

export function Badge({ tone = 'accent', children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium text-white ${TONES[tone]}`}>
      {children}
    </span>
  );
}
