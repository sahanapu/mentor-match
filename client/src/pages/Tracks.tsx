import { Link } from 'react-router';
import { DataGate } from '../components/DataGate';
import { EmptyState } from '../components/EmptyState';
import { Page } from '../components/Page';
import { buttonClass } from '../components/ui/Button';
import { useLessons } from '../features/tracks/progress';
import { useTracks } from '../lib/data';
import type { Track } from '../module_bindings/types';

/** Starter for TASK-052: every skill track, with how far this person has got. */
export function Tracks() {
  const { rows: tracks, isReady } = useTracks();
  return (
    <Page title="Tracks">
      <p className="mt-3 max-w-prose text-lg text-muted">
        Short lessons with a quiz after each one. Finish a track and its badge goes on your profile, where mentors see it.
      </p>
      <DataGate isReady={isReady} what="tracks">
        {tracks.length === 0 ? (
          <EmptyState
            action={
              <Link to="/mentors" className={buttonClass()}>
                Find a mentor
              </Link>
            }
          >
            No tracks are ready yet. A mentor can tell you what to learn first.
          </EmptyState>
        ) : (
          <ul className="mt-8 border-b border-line">
            {tracks.map((track) => (
              <TrackRow key={track.id} track={track} />
            ))}
          </ul>
        )}
      </DataGate>
    </Page>
  );
}

function TrackRow({ track }: { track: Track }) {
  const { lessons, passed } = useLessons(track.id);
  const done = lessons.filter((lesson) => passed.has(lesson.id)).length;

  return (
    <li className="group relative grid gap-x-10 gap-y-4 border-t border-line py-6 sm:grid-cols-[minmax(0,1fr)_14rem]">
      <div>
        <h2 className="text-xl">
          <Link
            to={`/tracks/${track.id}`}
            className="rounded-control underline-offset-4 group-hover:text-primary group-hover:underline after:absolute after:inset-0"
          >
            {track.title}
          </Link>
        </h2>
        <p className="text-muted">{track.field}</p>
        <p className="mt-1">{track.description}</p>
      </div>
      <div>
        <p className="text-sm">
          {done} of {lessons.length} lessons passed
        </p>
        <div aria-hidden="true" className="mt-2 flex gap-1">
          {lessons.map((lesson) => (
            <span key={lesson.id} className={`h-2 flex-1 rounded-full ${passed.has(lesson.id) ? 'bg-success' : 'bg-line'}`} />
          ))}
        </div>
      </div>
    </li>
  );
}
