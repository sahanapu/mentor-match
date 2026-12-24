import { Link } from 'react-router';
import { ChipFilter } from '../components/ChipFilter';
import { EmptyState } from '../components/EmptyState';
import { ListPage } from '../components/ListPage';
import { Fact, ListRow } from '../components/ListRow';
import { buttonClass } from '../components/ui/Button';
import { Checkbox } from '../components/ui/Checkbox';
import { Input } from '../components/ui/Input';
import { Rating } from '../components/ui/Rating';
import { Select } from '../components/ui/Select';
import { filterMentors, LEVELS, NO_FILTERS, reasonFor, useMentors } from '../features/mentors/mentors';
import { showTime } from '../lib/time';
import { toList, useFilters } from '../lib/useFilters';
import { mostCommon } from '../lib/words';

const SORTS = [
  ['match', 'Best match'],
  ['rating', 'Highest rated'],
  ['soonest', 'Soonest open time'],
] as const;

/** TASK-022 and TASK-024: search, filter and rank every mentor. */
export function Mentors() {
  const { mentors, isReady } = useMentors();
  const { filters, update, clear, activeCount } = useFilters(NO_FILTERS);
  const picked = toList(filters.interests);
  const shown = filterMentors(mentors, filters, picked);

  return (
    <ListPage
      title="Mentors"
      intro="Pick a few interests and see who shares them."
      noun={['mentor', 'mentors']}
      isReady={isReady}
      total={mentors.length}
      activeCount={activeCount}
      onClear={clear}
      search={
        <Input
          type="search"
          label="Search"
          placeholder="Name, field or interest"
          value={filters.q}
          onChange={(event) => update({ q: event.target.value })}
        />
      }
      filters={
        <>
          <ChipFilter
            label="Interests"
            options={mostCommon(mentors.flatMap((mentor) => mentor.interests), 10)}
            picked={picked}
            onChange={(interests) => update({ interests: interests.join() })}
          />
          <Select
            label="Level"
            options={[['', 'Any level'], ...Object.entries(LEVELS)]}
            value={filters.level}
            onChange={(event) => update({ level: event.target.value })}
          />
          <Select
            label="Sort by"
            options={SORTS}
            value={filters.sort}
            onChange={(event) => update({ sort: event.target.value })}
          />
          <Checkbox
            label="Taking requests now"
            checked={filters.open === '1'}
            onChange={(event) => update({ open: event.target.checked ? '1' : '' })}
          />
        </>
      }
      empty={
        <EmptyState
          action={
            <Link to="/signup" className={buttonClass()}>
              Become a mentor
            </Link>
          }
        >
          No mentors have joined yet. You could be the first.
        </EmptyState>
      }
      rows={shown.map((mentor, i) => {
        const { profile, interests, isAccepting, nextSlot } = mentor;
        const reason = reasonFor(mentor, picked);
        return (
          <ListRow
            key={profile.userId}
            to={`/u/${profile.userId}`}
            title={profile.displayName}
            badge={i === 0 && reason && filters.sort === 'match' ? 'Top match' : undefined}
            subtitle={[profile.field, profile.org].filter(Boolean).join(', ')}
            description={profile.headline}
            reason={reason}
            tags={interests}
            picked={picked}
            facts={
              <>
                <Fact label="Rating">
                  <Rating x10={profile.avgRatingX10} />
                </Fact>
                <Fact label={isAccepting ? 'Next open time' : 'Requests'}>
                  {!isAccepting ? 'Not taking requests' : nextSlot ? showTime(nextSlot.startsAt) : 'None posted yet'}
                </Fact>
              </>
            }
          />
        );
      })}
    />
  );
}
