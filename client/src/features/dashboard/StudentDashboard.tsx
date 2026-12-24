import { Link } from 'react-router';
import { BadgeList } from '../../components/BadgeList';
import { ConfirmButton } from '../../components/ConfirmButton';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { buttonClass } from '../../components/ui/Button';
import { Status } from '../../components/ui/Status';
import { useExternships, useMyApplications, useMyBookings, useMyRequests } from '../../lib/data';
import { showDay } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import { Sessions } from './Sessions';
import { APPLICATION_STATUS, REQUEST_STATUS } from './status';

/** Starter for TASK-028: what a student asked for, and where each request stands. */
export function StudentDashboard({ me }: { me: bigint }) {
  const requests = useMyRequests().rows;
  const bookings = useMyBookings().rows;
  const applications = useMyApplications().rows;
  const externships = useExternships().rows;
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <>
      <div className="mt-4">
        <BadgeList userId={me} />
      </div>

      <Section
        title="Your requests"
        action={
          <Link to="/mentors" className={buttonClass('secondary', 'sm')}>
            Find a mentor
          </Link>
        }
      >
        {requests.length === 0 && (
          <EmptyState
            action={
              <Link to="/mentors" className={buttonClass()}>
                Find a mentor
              </Link>
            }
          >
            You haven’t asked anyone yet. Pick a mentor and we’ll help you write the first note.
          </EmptyState>
        )}
        <ul className="divide-y divide-line">
          {requests.map((request) => {
            const [look, words] = REQUEST_STATUS[request.status.tag];
            const isBooked = bookings.some((b) => b.requestId === request.id && b.status.tag === 'Scheduled');
            return (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-5">
                <div className="max-w-prose">
                  <h3 className="text-lg">
                    <Link to={`/u/${request.mentorId}`} className="underline-offset-4 hover:text-primary hover:underline">
                      {nameOf(request.mentorId)}
                    </Link>
                  </h3>
                  <p>{request.projectSummary}</p>
                  <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                    <Status look={look}>{words}</Status> Sent {showDay(request.createdAt)}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {request.status.tag === 'Accepted' && (
                    <>
                      {!isBooked && (
                        <Link to={`/book/${request.id}`} className={buttonClass('primary', 'sm')}>
                          Pick a time
                        </Link>
                      )}
                      <Link to={`/chat/${request.id}`} className={buttonClass('secondary', 'sm')}>
                        Open chat
                      </Link>
                    </>
                  )}
                  {request.status.tag === 'Pending' && (
                    <ConfirmButton
                      action="Take back"
                      question="Take back this request?"
                      // TODO TASK-028: withdrawRequest({ requestId: request.id }).
                      onConfirm={() => unfinished('withdraw_request')}
                    >
                      <p>{nameOf(request.mentorId)} won’t be able to accept it. You can write a new one later.</p>
                    </ConfirmButton>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      <Sessions me={me} />

      {applications.length > 0 && (
        <Section title="Externship applications">
          <ul className="divide-y divide-line">
            {applications.map((application) => {
              const [look, words] = APPLICATION_STATUS[application.status.tag];
              return (
                <li key={application.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                  <Link to={`/externships/${application.externshipId}`} className="font-medium underline-offset-4 hover:underline">
                    {externships.find((e) => e.id === application.externshipId)?.title ?? 'Externship'}
                  </Link>
                  <Status look={look}>{words}</Status>
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </>
  );
}
