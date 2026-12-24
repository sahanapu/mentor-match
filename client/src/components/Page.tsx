import { useEffect, type ReactNode } from 'react';

export function useTabTitle(title: string) {
  useEffect(() => {
    document.title = title === 'MentorshipMatch' ? title : `${title} | MentorshipMatch`;
  }, [title]);
}

/** Wrapper for every page except Home: sets the browser tab title, the one <h1>, and the page width. */
export function Page({ title, children }: { title: string; children?: ReactNode }) {
  useTabTitle(title);

  return (
    <div className="mx-auto max-w-page px-4 py-12 md:py-16">
      <h1 className="text-4xl">{title}</h1>
      {children}
    </div>
  );
}
