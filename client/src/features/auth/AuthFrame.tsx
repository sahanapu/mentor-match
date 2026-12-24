import type { ReactNode } from 'react';
import { Page } from '../../components/Page';

type AuthFrameProps = {
  title: string;
  /** The heading and points on the blue side. */
  promise: string;
  points: string[];
  children: ReactNode;
};

/** Log in and Sign up: the form on the left, what you get on the right. */
export function AuthFrame({ title, promise, points, children }: AuthFrameProps) {
  return (
    <Page title={title}>
      <div className="mt-8 grid items-start gap-12 lg:grid-cols-[minmax(0,28rem)_minmax(0,1fr)] lg:gap-20">
        {children}
        <aside className="rounded-card bg-primary p-8 text-white md:p-10">
          <h2 className="text-3xl">{promise}</h2>
          <ol className="relative mt-8 space-y-6 before:absolute before:inset-y-3 before:left-[5px] before:w-0.5 before:bg-white/50">
            {points.map((point) => (
              <li key={point} className="relative pl-8">
                <span aria-hidden="true" className="absolute top-1.5 left-0 size-3 rounded-full bg-white" />
                {point}
              </li>
            ))}
          </ol>
        </aside>
      </div>
    </Page>
  );
}
