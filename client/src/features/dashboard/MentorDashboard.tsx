import { Link } from 'react-router';
import { BadgeList } from '../../components/BadgeList';
import { ConfirmButton } from '../../components/ConfirmButton';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { Button, buttonClass } from '../../components/ui/Button';
import { useMyRequests } from '../../lib/data';
import { showDay } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import { Availability } from '../availability/Availability';
import { Sessions } from './Sessions';

/** Starter for TASK-028: requests to answer, students already accepted, sessions and free times. */
export function MentorDashboard({ me }: { me: bigint }) {
  const requests = useMyRequests().rows.filter((request) => request.mentorId === me);
  const waiting = requests.filter((request) => request.status.tag === 'Pending');
  const accepted = requests.filter((request) => request.status.tag === 'Accepted');
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <>
      <Section title={waiting.length === 0 ? 'Requests' : `Requests to answer (${waiting.length})`}>
        {waiting.length === 0 && (
          <EmptyState
            action={
              <Link to={`/u/${me}`} className={buttonClass()}>
                See your profile
              </Link>
            }
          >
            No requests are waiting. New ones show up here the moment a student sends one.
          </EmptyState>
        )}
        <ul aria-live="polite" className="divide-y divide-line">
          {waiting.map((request) => (
            <li key={request.id} className="grid gap-x-10 gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="max-w-prose">
                <h3 className="text-lg">
                  <Link to={`/u/${request.studentId}`} className="underline-offset-4 hover:text-primary hover:underline">
                    {nameOf(request.studentId)}
                  </Link>
                </h3>
                <p className="text-sm text-muted">Sent {showDay(request.createdAt)}</p>
                <p className="mt-3 font-medium">{request.projectSummary}</p>
                <p className="mt-2 wrap-anywhere whitespace-pre-line">{request.note}</p>
                <div className="mt-3">
                  <BadgeList userId={request.studentId} />
                </div>
              </div>
              <div className="flex gap-2 self-start">
                {/* TODO TASK-028: respondRequest({ requestId: request.id, accept: true }), or false to decline. */}
                <Button size="sm" onClick={() => unfinished('respond_request')}>
                  Accept
                </Button>
                <ConfirmButton
                  action="Decline"
                  question={`Decline ${nameOf(request.studentId)}?`}
                  onConfirm={() => unfinished('respond_request')}
                >
                  <p>They will see that you declined and can ask someone else.</p>
                </ConfirmButton>
              </div>
            </li>
          ))}
        </ul>
      </Section>

      {accepted.length > 0 && (
        <Section title="Your students">
          <ul className="divide-y divide-line">
            {accepted.map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div>
                  <h3 className="text-lg">{nameOf(request.studentId)}</h3>
                  <p>{request.projectSummary}</p>
                </div>
                <Link to={`/chat/${request.id}`} className={buttonClass('secondary', 'sm')}>
                  Open chat
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <Sessions me={me} />
      <Availability me={me} />
    </>
  );
}
