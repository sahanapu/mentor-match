import { CircleCheck, CircleX, Clock } from 'lucide-react';

const LOOKS = {
  good: { Icon: CircleCheck, color: 'text-success' },
  waiting: { Icon: Clock, color: 'text-warning' },
  over: { Icon: CircleX, color: 'text-muted' },
};

/** Where something stands. Always an icon and a word, never color alone. */
export function Status({ look, children }: { look: keyof typeof LOOKS; children: string }) {
  const { Icon, color } = LOOKS[look];
  return (
    <span className={`inline-flex items-center gap-1.5 text-sm font-medium ${color}`}>
      <Icon aria-hidden="true" className="size-4 shrink-0" />
      {children}
    </span>
  );
}
