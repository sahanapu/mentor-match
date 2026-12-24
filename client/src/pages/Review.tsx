import { useState, type FormEvent } from 'react';
import { useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Button } from '../components/ui/Button';
import { ChoiceCards } from '../components/ui/ChoiceCards';
import { StarInput } from '../components/ui/StarInput';
import { Textarea } from '../components/ui/Textarea';
import { useMyBookings } from '../lib/data';
import { useMe, useNames } from '../lib/useMe';
import { useUnfinished } from '../lib/useUnfinished';

/** Starter for TASK-037. Still to write: sending the review and going back to the dashboard. */
export function Review() {
  const { bookingId } = useParams();
  const { account } = useMe();
  const { rows, isReady } = useMyBookings();
  const booking = rows.find((b) => String(b.id) === bookingId && b.status.tag === 'Completed');
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [visibility, setVisibility] = useState<'Public' | 'Private'>('Public');
  const nameOf = useNames();
  const unfinished = useUnfinished();

  if (!booking || !account) {
    return (
      <Page title="Review your session">
        <DataGate isReady={isReady} what="this session">
          <NotFoundHere what="finished session" to="/dashboard" back="Go to your dashboard" />
        </DataGate>
      </Page>
    );
  }

  const other = nameOf(booking.mentorId === account.id ? booking.studentId : booking.mentorId);

  function submit(event: FormEvent) {
    event.preventDefault();
    // TODO TASK-037: leaveReview({ bookingId: booking.id, rating, comment, visibility: { tag: visibility } }).
    unfinished('leave_review');
  }

  return (
    <Page title="Review your session">
      <p className="mt-3 text-lg text-muted">You talked with {other}.</p>
      <form onSubmit={submit} className="mt-8 max-w-xl space-y-6">
        <StarInput value={rating} onChange={setRating} />
        <Textarea
          label="What helped, and what didn’t?"
          value={comment}
          maxLength={1000}
          onChange={(event) => setComment(event.target.value)}
        />
        <ChoiceCards
          label="Who can read it?"
          columns={2}
          value={visibility}
          onChange={setVisibility}
          choices={[
            ['Public', 'Everyone', `Shown on ${other}’s profile.`],
            ['Private', `Only ${other}`, 'Hidden from everyone else.'],
          ]}
        />
        <Button type="submit" disabled={rating === 0}>
          Send review
        </Button>
      </form>
    </Page>
  );
}
