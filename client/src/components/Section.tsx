import type { ReactNode } from 'react';

type SectionProps = { title: string; action?: ReactNode; children: ReactNode };

/** A titled block inside a page, with an optional button on the right of the title. */
export function Section({ title, action, children }: SectionProps) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
