import { CircleCheck } from 'lucide-react';
import { Link, useParams, useSearchParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { buttonClass } from '../components/ui/Button';
import { useLessons } from '../features/tracks/progress';
import { Quiz } from '../features/tracks/Quiz';
import { useTracks } from '../lib/data';
import { useMe } from '../lib/useMe';

/** Starter for TASK-052: lessons on the left, the open one on the right with its quiz underneath. */
export function TrackDetail() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const { rows, isReady } = useTracks();
  const track = rows.find((t) => String(t.id) === id);
  const { lessons, passed } = useLessons(track?.id);
  const { account } = useMe();

  if (!track) {
    return (
      <Page title="Track">
        <DataGate isReady={isReady} what="this track">
          <NotFoundHere what="track" to="/tracks" back="See all tracks" />
        </DataGate>
      </Page>
    );
  }

  const isFinished = lessons.length > 0 && lessons.every((lesson) => passed.has(lesson.id));
  // ?lesson=2 opens the second lesson. Without it, open the first one not passed yet.
  const lesson =
    lessons.find((l) => String(l.position) === params.get('lesson')) ??
    lessons.find((l) => !passed.has(l.id)) ??
    lessons[0];

  return (
    <Page title={track.title}>
      <p className="mt-2 max-w-prose text-lg text-muted">{track.description}</p>
      {isFinished && account && (
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-card bg-primary p-6 text-white">
          <p className="font-heading text-2xl">You finished this track. The badge is on your profile.</p>
          <Link to={`/u/${account.id}`} className={buttonClass('light')}>
            See your profile
          </Link>
        </div>
      )}
      {!lesson ? (
        <EmptyState>This track has no lessons yet.</EmptyState>
      ) : (
        <div className="mt-8 grid gap-10 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16">
          <nav aria-label="Lessons">
            <ol className="space-y-1">
              {lessons.map((l) => (
                <li key={l.id}>
                  <Link
                    to={`?lesson=${l.position}`}
                    preventScrollReset
                    aria-current={l.id === lesson.id ? 'step' : undefined}
                    className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 transition-colors duration-150 hover:bg-surface aria-[current=step]:bg-primary-soft aria-[current=step]:font-medium"
                  >
                    {passed.has(l.id) ? (
                      <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
                    ) : (
                      <span aria-hidden="true" className="size-5 shrink-0 text-center text-muted tabular-nums">
                        {l.position}
                      </span>
                    )}
                    <span>
                      {l.title}
                      {passed.has(l.id) && <span className="sr-only"> (passed)</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </nav>
          <article className="max-w-prose">
            <h2 className="text-3xl">{lesson.title}</h2>
            {/* TODO TASK-052: lessons are written in markdown. Swap this for react-markdown (cite it), with no raw HTML. */}
            <div className="mt-4 text-lg wrap-anywhere whitespace-pre-line">{lesson.contentMd}</div>
            <h3 className="mt-10 mb-5 text-2xl">Quick check</h3>
            <Quiz key={lesson.id} moduleId={lesson.id} />
          </article>
        </div>
      )}
    </Page>
  );
}
