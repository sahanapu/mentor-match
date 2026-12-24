import { Link } from 'react-router';
import { ChipFilter } from '../components/ChipFilter';
import { EmptyState } from '../components/EmptyState';
import { ListPage } from '../components/ListPage';
import { Fact, ListRow } from '../components/ListRow';
import { buttonClass } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { CompetitionForm } from '../features/competitions/CompetitionForm';
import { useMyInterests } from '../features/externships/externships';
import { useCompetitions } from '../lib/data';
import { showDeadline } from '../lib/time';
import { toList, useFilters } from '../lib/useFilters';
import { useMe, useNames } from '../lib/useMe';
import { matchesSearch, mostCommon } from '../lib/words';

const NO_FILTERS = { q: '', fields: '' };

/** Starter for TASK-047: competitions that still take entries, soonest deadline first. */
export function Competitions() {
  const { rows, isReady } = useCompetitions();
  const { account } = useMe();
  const { filters, update, clear, activeCount } = useFilters(NO_FILTERS);
  const picked = toList(filters.fields);
  const myInterests = useMyInterests();
  const nameOf = useNames();

  const now = new Date();
  const open = rows.filter(({ status, deadline }) => status.tag === 'Open' && deadline.toDate() > now);
  const shown = open
    .filter(
      ({ title, prompt, field, prizeText }) =>
        matchesSearch([title, prompt, field, prizeText].join(' '), filters.q) &&
        (picked.length === 0 || picked.includes(field)),
    )
    .sort((a, b) => a.deadline.toDate().getTime() - b.deadline.toDate().getTime());
  const canHost = account?.role.tag === 'Mentor' || account?.role.tag === 'Company';

  return (
    <ListPage
      title="Competitions"
      intro="Make something and show how you think. The prizes are internships and time in real labs."
      action={canHost && <CompetitionForm />}
      noun={['competition', 'competitions']}
      isReady={isReady}
      total={open.length}
      activeCount={activeCount}
      onClear={clear}
      search={
        <Input
          type="search"
          label="Search"
          placeholder="Title, field or prize"
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
        />
      }
      filters={
        <ChipFilter
          label="Field"
          options={mostCommon(open.map((competition) => competition.field), 10)}
          picked={picked}
          onChange={(fields) => update({ fields: fields.join() })}
        />
      }
      empty={
        <EmptyState
          action={
            <Link to="/tracks" className={buttonClass()}>
              Learn a skill first
            </Link>
          }
        >
          No competitions are open right now. A skill track is a good way to get ready for the next one.
        </EmptyState>
      }
      rows={shown.map((competition) => (
        <ListRow
          key={competition.id}
          to={`/competitions/${competition.id}`}
          title={competition.title}
          subtitle={`Hosted by ${nameOf(competition.hostId)}`}
          description={competition.prompt}
          reason={
            myInterests.includes(competition.field.toLowerCase())
              ? `Matches your interest in ${competition.field.toLowerCase()}.`
              : undefined
          }
          tags={[competition.field]}
          picked={picked}
          facts={
            <>
              <Fact label="Prize">{competition.prizeText}</Fact>
              <Fact label="Closes">{showDeadline(competition.deadline)}</Fact>
            </>
          }
        />
      ))}
    />
  );
}
