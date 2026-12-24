import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { useTabTitle } from '../components/Page';
import { buttonClass } from '../components/ui/Button';
import { rankMentors, type Interest } from '../features/home/demo';
import { MatchBoard } from '../features/home/MatchBoard';
import { MentorSection } from '../features/home/MentorSection';
import { NoteDemo } from '../features/home/NoteDemo';
import { ProofSection } from '../features/home/ProofSection';

const RULES = [
  ['A yes comes first', 'Chat opens only after a mentor accepts your request.'],
  ['You choose what is public', 'Your bio, your goals and your reviews can each be public or private.'],
  ['Anything can be reported', 'Report a profile, a message or a review, and an admin looks at it.'],
];

/** The two ways in, shown at the top and again at the bottom. */
function StartButtons() {
  return (
    <div className="flex flex-wrap gap-3">
      <Link to="/mentors" className={buttonClass('light')}>
        Find a mentor
      </Link>
      <Link to="/signup" className={buttonClass('light-outline')}>
        Become a mentor
      </Link>
    </div>
  );
}

/** The matching demo and the note demo share one choice: pick a mentor above, write to them below. */
export function Home() {
  useTabTitle('MentorshipMatch');
  const [picked, setPicked] = useState<Interest[]>(['Robotics', 'Coding', 'Design']);
  const [clickedId, setClickedId] = useState<string>();

  const matches = useMemo(() => rankMentors(picked), [picked]);
  const chosen = matches.find(({ mentor }) => mentor.id === clickedId) ?? matches[0];

  function toggle(interest: Interest) {
    setPicked((now) => (now.includes(interest) ? now.filter((i) => i !== interest) : [...now, interest]));
  }

  return (
    <>
      <section className="bg-primary text-white">
        <div className="mx-auto max-w-page px-4 py-12 md:py-14">
          <div className="grid items-end gap-x-12 gap-y-6 lg:grid-cols-[1fr_22rem]">
            <h1 className="text-display">Pick what you’re into. Meet someone who does it for a living.</h1>
            <div>
              <p className="mb-5 text-lg">
                See which mentors share your interests, and get help writing the first message.
              </p>
              <StartButtons />
            </div>
          </div>
          <div className="mt-12">
            <MatchBoard
              picked={picked}
              onToggle={toggle}
              matches={matches}
              chosenId={chosen?.mentor.id}
              onChoose={setClickedId}
            />
          </div>
          <p className="mt-6 text-sm">Try it. These mentors are made up. Sign up to see real ones.</p>
        </div>
      </section>

      <section className="mx-auto max-w-page px-4 py-16 md:py-24">
        <h2 className="max-w-2xl text-3xl md:text-4xl">Never start from a blank page</h2>
        <p className="mt-4 max-w-prose text-lg text-muted">
          Say what you’re working on and get a draft to edit. Send this one, then answer it as the mentor.
        </p>
        {chosen ? (
          <NoteDemo key={`${chosen.mentor.id} ${chosen.shared}`} match={chosen} />
        ) : (
          <p className="mt-10">Pick an interest at the top of the page to see a draft.</p>
        )}
      </section>

      <MentorSection />
      <ProofSection />

      <section className="border-t border-line">
        <div className="mx-auto max-w-page px-4 py-16">
          <h2 className="text-3xl">Rules that protect both sides</h2>
          <dl className="mt-8 grid gap-8 md:grid-cols-3 md:gap-12">
            {RULES.map(([rule, meaning]) => (
              <div key={rule}>
                <dt className="font-heading text-xl font-semibold tracking-tight">{rule}</dt>
                <dd className="mt-2 text-muted">{meaning}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="bg-primary text-white">
        <div className="mx-auto flex max-w-page flex-wrap items-center justify-between gap-6 px-4 py-16">
          <h2 className="text-3xl md:text-4xl">Three interests is enough to start.</h2>
          <StartButtons />
        </div>
      </section>
    </>
  );
}
