import { Link, useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { Facts } from '../components/Facts';
import { FlagMenu } from '../components/FlagMenu';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Section } from '../components/Section';
import { buttonClass } from '../components/ui/Button';
import { Status } from '../components/ui/Status';
import { EntryForm } from '../features/competitions/EntryForm';
import { HostEntries } from '../features/competitions/HostEntries';
import { useCompetitions, useMySubmissions } from '../lib/data';
import { showDeadline } from '../lib/time';
import { useMe, useNames } from '../lib/useMe';

/** Starter for TASK-047. The host sees entries to score, students see their entry or the form. */
export function CompetitionDetail() {
  const { id } = useParams();
  const { rows, isReady } = useCompetitions();
  const competition = rows.find((c) => String(c.id) === id);
  const myEntry = useMySubmissions().rows.find((entry) => entry.competitionId === competition?.id);
  const { account } = useMe();
  const nameOf = useNames();

  if (!competition) {
    return (
      <Page title="Competition">
        <DataGate isReady={isReady} what="this competition">
          <NotFoundHere what="competition" to="/competitions" back="See all competitions" />
        </DataGate>
      </Page>
    );
  }

  const isOpen = competition.status.tag === 'Open' && competition.deadline.toDate() > new Date();

  return (
    <Page title={competition.title}>
      <p className="mt-2 text-lg text-muted">Hosted by {nameOf(competition.hostId)}</p>
      <Facts
        facts={[
          ['Prize', competition.prizeText],
          ['Field', competition.field],
          ['Closes', isOpen ? showDeadline(competition.deadline) : 'Closed'],
        ]}
      />
      <p className="mt-6 max-w-prose text-lg wrap-anywhere whitespace-pre-line">{competition.prompt}</p>

      {account?.id === competition.hostId ? (
        <HostEntries competition={competition} />
      ) : (
        <Section title="Your entry">
          {myEntry ? (
            <div className="max-w-prose space-y-2">
              <Status look={myEntry.score === undefined ? 'waiting' : 'good'}>
                {myEntry.score === undefined ? 'Sent, not scored yet' : `Scored ${myEntry.score} out of 100`}
              </Status>
              <p className="wrap-anywhere">{myEntry.summary}</p>
              <a href={myEntry.link} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-4">
                Open your work
              </a>
            </div>
          ) : !isOpen ? (
            <p>This competition is closed.</p>
          ) : account?.role.tag === 'Student' ? (
            <EntryForm />
          ) : account ? (
            <p>Only students can enter.</p>
          ) : (
            <Link to="/login" className={buttonClass()}>
              Log in to enter
            </Link>
          )}
        </Section>
      )}

      <div className="mt-10 border-t border-line pt-4">
        <FlagMenu kind="Competition" id={competition.id} what="this competition" spellOut />
      </div>
    </Page>
  );
}
