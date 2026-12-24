import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { JoinedDots } from './Logo';
import { Badge } from './ui/Badge';

type ListRowProps = {
  to: string;
  title: string;
  subtitle: string;
  description: string;
  /** Why this one fits the reader. Marked with the logo's line. */
  reason?: string;
  badge?: string;
  tags: string[];
  /** Tags to fill in because the reader picked them. */
  picked: string[];
  /** Short facts for the right side, such as the next open time. */
  facts: ReactNode;
};

/** One wide row in a list. The title is the only link, stretched so the whole row can be clicked. */
export function ListRow({ to, title, subtitle, description, reason, badge, tags, picked, facts }: ListRowProps) {
  return (
    <li className="group relative grid gap-x-8 gap-y-4 border-t border-line py-6 sm:grid-cols-[minmax(0,1fr)_11rem]">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h2 className="text-xl">
            <Link
              to={to}
              className="rounded-control underline-offset-4 group-hover:text-primary group-hover:underline after:absolute after:inset-0"
            >
              {title}
            </Link>
          </h2>
          {badge && <Badge>{badge}</Badge>}
        </div>
        <p className="mt-0.5 text-muted">{subtitle}</p>
        <p className="mt-2 line-clamp-2 max-w-prose wrap-anywhere">{description}</p>
        {reason && (
          <p className="mt-2 flex items-center gap-2 font-medium text-primary">
            <JoinedDots className="h-3.5 w-5 shrink-0" />
            {reason}
          </p>
        )}
        <ul aria-label="Topics" className="mt-3 flex flex-wrap gap-2 text-sm">
          {tags.map((tag) => (
            <li
              key={tag}
              className={`rounded-full px-3 py-1 first-letter:uppercase ${picked.includes(tag) ? 'bg-primary text-white' : 'bg-primary-soft'}`}
            >
              {tag}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 text-sm sm:flex-col sm:gap-y-3 sm:pt-1">{facts}</div>
    </li>
  );
}

/** A small label over its value, for the right side of a row. */
export function Fact({ label, children }: { label: string; children: ReactNode }) {
  return (
    <p>
      <span className="block text-muted">{label}</span>
      <span className="font-medium">{children}</span>
    </p>
  );
}
