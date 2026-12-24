import { useState } from 'react';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Section } from '../../components/Section';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useHostSubmissions } from '../../lib/data';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import type { Competition, Submission } from '../../module_bindings/types';

/** Starter for TASK-047: only the host sees the entries. They score each one, then close. */
export function HostEntries({ competition }: { competition: Competition }) {
  const entries = useHostSubmissions()
    .rows.filter((entry) => entry.competitionId === competition.id)
    .sort((a, b) => (b.score ?? -1) - (a.score ?? -1));
  const unscored = entries.filter((entry) => entry.score === undefined).length;
  const unfinished = useUnfinished();

  return (
    <Section
      title={`Entries (${entries.length})`}
      action={
        competition.status.tag !== 'Closed' && (
          <ConfirmButton
            action="Close and award"
            question="Close this competition?"
            // TODO TASK-047: closeCompetition({ competitionId: competition.id }).
            onConfirm={() => unfinished('close_competition')}
          >
            <p>
              The top three get a badge on their profile, and nobody can enter after this.
              {unscored > 0 && ` ${unscored} ${unscored === 1 ? 'entry has' : 'entries have'} no score yet.`}
            </p>
          </ConfirmButton>
        )
      }
    >
      {entries.length === 0 && <p className="text-muted">Entries show up here as students send them.</p>}
      <ul className="divide-y divide-line">
        {entries.map((entry) => (
          <Entry key={entry.id} entry={entry} />
        ))}
      </ul>
    </Section>
  );
}

function Entry({ entry }: { entry: Submission }) {
  const [score, setScore] = useState(entry.score?.toString() ?? '');
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <li className="flex flex-wrap items-end justify-between gap-x-8 gap-y-3 py-5">
      <div className="max-w-prose">
        <h3 className="text-lg">{nameOf(entry.studentId)}</h3>
        <p className="wrap-anywhere">{entry.summary}</p>
        <a href={entry.link} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">
          Open their work
        </a>
      </div>
      <form
        className="flex items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          // TODO TASK-047: scoreSubmission({ submissionId: entry.id, score: Number(score), placement: undefined }).
          unfinished('score_submission');
        }}
      >
        <Input
          label="Score out of 100"
          type="number"
          min={0}
          max={100}
          required
          value={score}
          onChange={(event) => setScore(event.target.value)}
        />
        <Button type="submit" variant="secondary">
          Save
        </Button>
      </form>
    </li>
  );
}
