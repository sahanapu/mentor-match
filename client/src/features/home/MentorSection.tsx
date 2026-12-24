import { useId, useState } from 'react';

/** The server allows 1 to 20 open requests per mentor. */
const MAX = 20;

/** For mentors: try the limit that keeps requests manageable. */
export function MentorSection() {
  const [limit, setLimit] = useState(5);
  const sliderId = useId();

  return (
    <section className="bg-surface">
      <div className="mx-auto grid max-w-page gap-10 px-4 py-16 md:grid-cols-2 md:gap-16 md:py-24">
        <div>
          <h2 className="text-3xl md:text-4xl">Mentors, you set the limit</h2>
          <p className="mt-4 max-w-prose text-lg text-muted">
            There are far more students than mentors. You decide how many can ask at once.
          </p>
          <dl className="mt-8 space-y-5">
            <div>
              <dt className="font-medium">Your times only</dt>
              <dd className="text-muted">Add when you are free. Students can book those times and nothing else.</dd>
            </div>
            <div>
              <dt className="font-medium">Pause when you need to</dt>
              <dd className="text-muted">Stop new requests with one switch. The students you accepted stay with you.</dd>
            </div>
          </dl>
        </div>

        <div className="self-center rounded-card border border-line bg-white p-5 shadow-card sm:p-8">
          <label htmlFor={sliderId} className="font-medium">
            Open requests at one time
          </label>
          <p aria-hidden="true" className="mt-1 font-heading text-display font-semibold text-primary tabular-nums">
            {limit}
          </p>
          <input
            id={sliderId}
            type="range"
            min={1}
            max={MAX}
            value={limit}
            onChange={(event) => setLimit(Number(event.target.value))}
            className="mt-2 h-11 w-full cursor-pointer rounded-control accent-primary"
          />
          <div aria-hidden="true" className="mt-3 grid grid-cols-10 gap-2">
            {Array.from({ length: MAX }, (_, i) => (
              <span
                key={i}
                className={`aspect-square rounded-full border-2 transition-colors duration-150 ${i < limit ? 'border-primary bg-primary' : 'border-line bg-white'}`}
              />
            ))}
          </div>
          <p className="mt-5">
            {limit === 1 ? 'One student' : `${limit} students`} can be waiting on you. The next one is shown similar
            mentors instead.
          </p>
        </div>
      </div>
    </section>
  );
}
