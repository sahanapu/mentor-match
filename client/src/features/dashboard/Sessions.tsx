import { Link } from 'react-router';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Section } from '../../components/Section';
import { Button, buttonClass } from '../../components/ui/Button';
import { Status } from '../../components/ui/Status';
import { useMyBookings, useReviews, useSlots } from '../../lib/data';
import { showTime } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import { BOOKING_STATUS } from './status';

/** Every session this person is part of, on both the student and the mentor dashboard. */
export function Sessions({ me }: { me: bigint }) {
  const bookings = useMyBookings().rows;
  const slots = useSlots().rows;
  const reviews = useReviews().rows;
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <Section title="Sessions">
      {bookings.length === 0 && <p className="text-muted">Booked sessions show up here.</p>}
      <ul className="divide-y divide-line">
        {bookings.map((booking) => {
          const other = booking.mentorId === me ? booking.studentId : booking.mentorId;
          const slot = slots.find((s) => s.id === booking.slotId);
          const hasEnded = slot && slot.endsAt.toDate() < new Date();
          const hasReviewed = reviews.some((r) => r.bookingId === booking.id && r.reviewerId === me);
          const [look, words] = BOOKING_STATUS[booking.status.tag];
          return (
            <li key={booking.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
              <div>
                <h3 className="text-lg">
                  {booking.mode.tag === 'Video' ? 'Video call' : 'Chat'} with {nameOf(other)}
                </h3>
                {slot && <p>{showTime(slot.startsAt)}</p>}
                <Status look={look}>{words}</Status>
              </div>
              <div className="flex flex-wrap gap-2">
                {booking.status.tag === 'Scheduled' && (
                  <>
                    {booking.videoUrl && (
                      <a href={booking.videoUrl} target="_blank" rel="noreferrer" className={buttonClass('primary', 'sm')}>
                        Join call
                      </a>
                    )}
                    {hasEnded ? (
                      // TODO TASK-032: completeBooking({ bookingId: booking.id }). It opens the review page for both people.
                      <Button size="sm" onClick={() => unfinished('complete_booking')}>
                        Mark as done
                      </Button>
                    ) : (
                      <ConfirmButton
                        action="Cancel session"
                        question="Cancel this session?"
                        // TODO TASK-032: cancelBooking({ bookingId: booking.id }).
                        onConfirm={() => unfinished('cancel_booking')}
                      >
                        <p>{nameOf(other)} will see that it was cancelled, and the time opens up again.</p>
                      </ConfirmButton>
                    )}
                  </>
                )}
                {booking.status.tag === 'Completed' && !hasReviewed && (
                  <Link to={`/review/${booking.id}`} className={buttonClass('secondary', 'sm')}>
                    Leave a review
                  </Link>
                )}
              </div>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
