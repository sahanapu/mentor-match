import { Link } from 'react-router';
import { BadgeList } from '../../components/BadgeList';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Section } from '../../components/Section';
import { Button } from '../../components/ui/Button';
import { Status } from '../../components/ui/Status';
import { useCompanyApplications } from '../../lib/data';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';
import { APPLICATION_STATUS } from '../dashboard/status';

/** Starter for TASK-050: only the company that posted the externship sees who applied. */
export function Applicants({ externshipId }: { externshipId: bigint }) {
  const applications = useCompanyApplications().rows.filter((a) => a.externshipId === externshipId);
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <Section title={`Applicants (${applications.length})`}>
      {applications.length === 0 && <p className="text-muted">Applications show up here as students send them.</p>}
      <ul className="divide-y divide-line">
        {applications.map((application) => {
          const [look, words] = APPLICATION_STATUS[application.status.tag];
          const name = nameOf(application.studentId);
          return (
            <li key={application.id} className="grid gap-x-10 gap-y-4 py-6 md:grid-cols-[minmax(0,1fr)_auto]">
              <div className="max-w-prose">
                <h3 className="text-lg">
                  <Link to={`/u/${application.studentId}`} className="underline-offset-4 hover:text-primary hover:underline">
                    {name}
                  </Link>
                </h3>
                <Status look={look}>{words}</Status>
                <p className="mt-2 wrap-anywhere whitespace-pre-line">{application.statement}</p>
                <div className="mt-3">
                  <BadgeList userId={application.studentId} />
                </div>
              </div>
              {application.status.tag === 'Submitted' && (
                <div className="flex gap-2 self-start">
                  {/* TODO TASK-050: decideApplication({ applicationId: application.id, accept: true }), or false. */}
                  <Button size="sm" onClick={() => unfinished('decide_application')}>
                    Accept
                  </Button>
                  <ConfirmButton
                    action="Decline"
                    question={`Decline ${name}?`}
                    onConfirm={() => unfinished('decide_application')}
                  >
                    <p>They will see your answer right away.</p>
                  </ConfirmButton>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
