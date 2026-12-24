import { Link } from 'react-router';
import { MatchLines } from '../../components/MatchLines';

const PROOF = [
  {
    id: 'badge',
    fact: 'Arduino basics',
    detail: 'Badge',
    source: 'Skill tracks',
    to: '/tracks',
    how: 'Short lessons with a quiz. Finish the track and the badge goes on your profile.',
  },
  {
    id: 'placement',
    fact: '2nd place, Bridge Challenge',
    detail: 'Competition',
    source: 'Competitions',
    to: '/competitions',
    how: 'Mentors post a problem to solve. The top three entries earn a badge.',
  },
  {
    id: 'rating',
    fact: '4.8 out of 5',
    detail: 'From 3 sessions',
    source: 'Session reviews',
    how: 'After you talk, you and your mentor can each leave a review.',
  },
];

const PAIRS = PROOF.map(({ id }) => ({ from: id, to: `${id}-source` }));

/** A student card, with a line from each fact to where it was earned. */
export function ProofSection() {
  return (
    <section className="mx-auto max-w-page px-4 py-16 md:py-24">
      <h2 className="max-w-2xl text-3xl md:text-4xl">Your work speaks before you do</h2>
      <p className="mt-4 max-w-prose text-lg text-muted">
        This is the card a mentor sees with your request. Everything on it is something you did here.
      </p>

      <div className="relative mt-10 grid gap-10 md:grid-cols-[5fr_6fr] md:gap-28">
        <MatchLines pairs={PAIRS} className="hidden text-primary md:block" />

        <div className="flex flex-col rounded-card border border-line bg-white shadow-card">
          <div className="p-5">
            <h3 className="text-2xl">Sam Ortega</h3>
            <p className="text-muted">High school student</p>
          </div>
          <dl className="grid grow auto-rows-fr">
            {PROOF.map(({ id, fact, detail }) => (
              <div
                key={id}
                data-line={id}
                className="relative flex flex-col-reverse justify-center border-t border-line px-5 py-4"
              >
                <dt className="text-sm text-muted">{detail}</dt>
                <dd className="text-lg font-medium">{fact}</dd>
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 -right-1.5 hidden size-3 -translate-y-1/2 rounded-full bg-primary md:block"
                />
              </div>
            ))}
          </dl>
        </div>

        <ul className="grid gap-8">
          {PROOF.map(({ id, source, to, how }) => (
            <li key={id} data-line={`${id}-source`} className="relative flex flex-col justify-center md:pl-6">
              <span
                aria-hidden="true"
                className="absolute top-1/2 -left-1.5 hidden size-3 -translate-y-1/2 rounded-full bg-primary md:block"
              />
              <h3 className="text-xl">
                {to ? (
                  <Link to={to} className="text-primary underline underline-offset-4 hover:text-primary-hover">
                    {source}
                  </Link>
                ) : (
                  source
                )}
              </h3>
              <p className="mt-1">{how}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
