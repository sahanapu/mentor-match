import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Button, buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ChoiceCards } from '../components/ui/ChoiceCards';
import { WeekSlots } from '../features/availability/WeekSlots';
import { openSlots } from '../features/mentors/mentors';
import { useMyBookings, useMyRequests, useSlots } from '../lib/data';
import { showClock, showTime } from '../lib/time';
import { useNames } from '../lib/useMe';
import { useUnfinished } from '../lib/useUnfinished';

const MODES = [
  ['Video', 'Video call', 'You both get a link to the same room.'],
  ['Chat', 'Chat', 'Type back and forth on this site.'],
] as const;

/**
 * Starter for TASK-032. The times are live, so one that another student books disappears here.
 * Once the booking is saved, it arrives in `my_bookings` and this page turns into the confirmation.
 */
export function Booking() {
  const { requestId } = useParams();
  const { rows: requests, isReady } = useMyRequests();
  const request = requests.find((r) => String(r.id) === requestId && r.status.tag === 'Accepted');
  const booking = useMyBookings().rows.find((b) => b.requestId === request?.id && b.status.tag === 'Scheduled');
  const allSlots = useSlots().rows;
  const [slotId, setSlotId] = useState<bigint>();
  const [mode, setMode] = useState<'Video' | 'Chat'>('Video');
  const nameOf = useNames();
  const unfinished = useUnfinished();

  if (!request) {
    return (
      <Page title="Book a session">
        <DataGate isReady={isReady} what="this request">
          <NotFoundHere what="accepted request" to="/dashboard" back="Go to your dashboard" />
        </DataGate>
      </Page>
    );
  }

  const mentor = nameOf(request.mentorId);

  if (booking) {
    const slot = allSlots.find((s) => s.id === booking.slotId);
    return (
      <Page title="You’re booked">
        <p className="mt-3 text-lg">
          {booking.mode.tag === 'Video' ? 'Video call' : 'Chat'} with {mentor}
          {slot && `, ${showTime(slot.startsAt)}`}
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link to={`/chat/${request.id}`} className={buttonClass()}>
            Open chat
          </Link>
          <Link to="/dashboard" className={buttonClass('secondary')}>
            Go to your dashboard
          </Link>
        </div>
      </Page>
    );
  }

  const slots = openSlots(allSlots, request.mentorId);
  // Undefined again if someone else takes the time first.
  const picked = slots.find((slot) => slot.id === slotId);

  function book() {
    // TODO TASK-032: bookSession({ requestId: request.id, slotId: picked.id, mode: { tag: mode } }).
    // The server answers "That time was just taken." if another student was faster.
    unfinished('book_session');
  }

  return (
    <Page title="Book a session">
      <p className="mt-3 text-lg text-muted">Pick a time with {mentor}. Times are in your time zone.</p>
      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <WeekSlots slots={slots}>
          {(slot) => (
            <button
              type="button"
              aria-pressed={slot.id === picked?.id}
              onClick={() => setSlotId(slot.id)}
              className="h-11 rounded-control border border-line-strong bg-white px-1.5 text-sm font-medium whitespace-nowrap transition-colors duration-150 hover:border-primary aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-white"
            >
              {showClock(slot.startsAt)}
            </button>
          )}
        </WeekSlots>
        <Card className="space-y-5 self-start">
          <ChoiceCards label="How you’ll talk" choices={MODES} value={mode} onChange={setMode} />
          <p aria-live="polite">{picked ? showTime(picked.startsAt) : 'No time picked yet.'}</p>
          <Button className="w-full" disabled={!picked} onClick={book}>
            Book this time
          </Button>
        </Card>
      </div>
    </Page>
  );
}
