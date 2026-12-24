import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Section } from '../../components/Section';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Checkbox } from '../../components/ui/Checkbox';
import { Input } from '../../components/ui/Input';
import { Select } from '../../components/ui/Select';
import { useMentorSettings, useSlots } from '../../lib/data';
import { showClock, showTime } from '../../lib/time';
import { useUnfinished } from '../../lib/useUnfinished';
import { WeekSlots } from './WeekSlots';
import { openSlots } from '../mentors/mentors';

const LENGTHS = [
  ['30', '30 minutes'],
  ['45', '45 minutes'],
  ['60', '1 hour'],
] as const;

/** Starter for TASK-019: the times a mentor is free, and how many students can ask at once. */
export function Availability({ me }: { me: bigint }) {
  const slots = openSlots(useSlots().rows, me);
  const settings = useMentorSettings().rows.find((s) => s.userId === me);
  const [starts, setStarts] = useState('');
  const [minutes, setMinutes] = useState('30');
  const unfinished = useUnfinished();

  function addSlot(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-019: addSlot({ startsAt, endsAt }) with Timestamp.fromDate(new Date(starts)) and the same plus `minutes`.
    // The server wants 15 to 120 minutes, in the future, with no overlap.
    unfinished('add_slot');
  }

  return (
    <Section title="When you are free">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <WeekSlots slots={slots}>
          {(slot) => (
            <button
              type="button"
              // TODO TASK-019: removeSlot({ slotId: slot.id }).
              onClick={() => unfinished('remove_slot')}
              className="flex h-9 items-center gap-1 rounded-control bg-primary-soft px-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:bg-line"
            >
              {showClock(slot.startsAt)}
              <X aria-hidden="true" className="size-3.5" />
              <span className="sr-only">Remove {showTime(slot.startsAt)}</span>
            </button>
          )}
        </WeekSlots>

        <div className="space-y-6">
          <form onSubmit={addSlot} className="space-y-4">
            <Input label="Start" type="datetime-local" required value={starts} onChange={(e) => setStarts(e.target.value)} />
            <Select label="Length" options={LENGTHS} value={minutes} onChange={(e) => setMinutes(e.target.value)} />
            <Button type="submit" variant="secondary">
              Add this time
            </Button>
          </form>
          <Card className="space-y-4">
            {/* TODO TASK-019: both of these call setMentorSettings({ accepting, maxOpenRequests }). */}
            <Checkbox
              label="Taking requests"
              checked={settings?.accepting ?? false}
              onChange={() => unfinished('set_mentor_settings')}
            />
            <Select
              label="Open requests at one time"
              options={Array.from({ length: 20 }, (_, i) => [`${i + 1}`, `${i + 1}`] as const)}
              value={`${settings?.maxOpenRequests ?? 5}`}
              onChange={() => unfinished('set_mentor_settings')}
            />
          </Card>
        </div>
      </div>
    </Section>
  );
}
