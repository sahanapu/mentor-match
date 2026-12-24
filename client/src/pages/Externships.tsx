import { Link } from 'react-router';
import { ChipFilter } from '../components/ChipFilter';
import { EmptyState } from '../components/EmptyState';
import { ListPage } from '../components/ListPage';
import { Fact, ListRow } from '../components/ListRow';
import { buttonClass } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { ExternshipForm } from '../features/externships/ExternshipForm';
import { filterListings, NO_FILTERS, useOpenExternships } from '../features/externships/externships';
import { showDeadline } from '../lib/time';
import { toList, useFilters } from '../lib/useFilters';
import { useMe } from '../lib/useMe';
import { mostCommon } from '../lib/words';

const SORTS = [
  ['match', 'Best match'],
  ['closing', 'Closing soonest'],
  ['shortest', 'Shortest first'],
] as const;

/** TASK-050: externships that are still open. Same frame as the Mentors page. */
export function Externships() {
  const { listings, isReady } = useOpenExternships();
  const { account } = useMe();
  const { filters, update, clear, activeCount } = useFilters(NO_FILTERS);
  const picked = toList(filters.fields);
  const shown = filterListings(listings, filters, picked);

  return (
    <ListPage
      title="Externships"
      intro="Short projects with real companies. Apply with a few sentences about why you want it."
      action={account?.role.tag === 'Company' && <ExternshipForm />}
      noun={['externship', 'externships']}
      isReady={isReady}
      total={listings.length}
      activeCount={activeCount}
      onClear={clear}
      search={
        <Input
          type="search"
          label="Search"
          placeholder="Title, company or field"
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
        />
      }
      filters={
        <>
          <ChipFilter
            label="Field"
            options={mostCommon(listings.map(({ externship }) => externship.field), 10)}
            picked={picked}
            onChange={(fields) => update({ fields: fields.join() })}
          />
          <Select
            label="Sort by"
            options={SORTS}
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value })}
          />
          <Checkbox
            label="Remote only"
            checked={filters.remote === '1'}
            onChange={(event) => update({ remote: event.target.checked ? '1' : '' })}
          />
        </>
      }
      empty={
        <EmptyState
          action={
            <Link to="/mentors" className={buttonClass()}>
              Find a mentor
            </Link>
          }
        >
          No externships are open right now. A mentor can help you get ready for the next one.
        </EmptyState>
      }
      rows={shown.map(({ externship, company, matchesMe }) => (
        <ListRow
          key={externship.id}
          to={`/externships/${externship.id}`}
          title={externship.title}
          subtitle={company}
          description={externship.description}
          reason={matchesMe ? `Matches your interest in ${externship.field.toLowerCase()}.` : undefined}
          tags={[externship.field, externship.remote ? 'Remote' : 'In person']}
          picked={picked}
          facts={
            <>
              <Fact label="Length">{externship.weeks === 1 ? '1 week' : `${externship.weeks} weeks`}</Fact>
              <Fact label="Closes">{showDeadline(externship.deadline)}</Fact>
            </>
          }
        />
      ))}
    />
  );
}
