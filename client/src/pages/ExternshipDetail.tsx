import { Link, useParams } from 'react-router';
import { DataGate } from '../components/DataGate';
import { Facts } from '../components/Facts';
import { FlagMenu } from '../components/FlagMenu';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Section } from '../components/Section';
import { buttonClass } from '../components/ui/Button';
import { Status } from '../components/ui/Status';
import { APPLICATION_STATUS } from '../features/dashboard/status';
import { Applicants } from '../features/externships/Applicants';
import { ApplyForm } from '../features/externships/ApplyForm';
import { useExternships, useMyApplications } from '../lib/data';
import { showDeadline } from '../lib/time';
import { useMe, useNames } from '../lib/useMe';

/** Starter for TASK-050. The company sees applicants, students see their application or the form. */
export function ExternshipDetail() {
  const { id } = useParams();
  const { rows, isReady } = useExternships();
  const externship = rows.find((e) => String(e.id) === id);
  const mine = useMyApplications().rows.find((application) => application.externshipId === externship?.id);
  const { account } = useMe();
  const nameOf = useNames();

  if (!externship) {
    return (
      <Page title="Externship">
        <DataGate isReady={isReady} what="this externship">
          <NotFoundHere what="externship" to="/externships" back="See all externships" />
        </DataGate>
      </Page>
    );
  }

  const isOpen = externship.status.tag === 'Open' && externship.deadline.toDate() > new Date();

  return (
    <Page title={externship.title}>
      <p className="mt-2 text-lg text-muted">{nameOf(externship.companyId)}</p>
      <Facts
        facts={[
          ['Length', externship.weeks === 1 ? '1 week' : `${externship.weeks} weeks`],
          ['Where', externship.remote ? 'Remote' : 'In person'],
          ['Field', externship.field],
          ['Closes', isOpen ? showDeadline(externship.deadline) : 'Closed'],
        ]}
      />
      <p className="mt-6 max-w-prose text-lg wrap-anywhere whitespace-pre-line">{externship.description}</p>

      {account?.id === externship.companyId ? (
        <Applicants externshipId={externship.id} />
      ) : (
        <Section title="Your application">
          {mine ? (
            <div className="max-w-prose space-y-2">
              <Status look={APPLICATION_STATUS[mine.status.tag][0]}>{APPLICATION_STATUS[mine.status.tag][1]}</Status>
              <p className="wrap-anywhere whitespace-pre-line">{mine.statement}</p>
            </div>
          ) : !isOpen ? (
            <p>This externship is closed.</p>
          ) : account?.role.tag === 'Student' ? (
            <ApplyForm />
          ) : account ? (
            <p>Only students can apply.</p>
          ) : (
            <Link to="/login" className={buttonClass()}>
              Log in to apply
            </Link>
          )}
        </Section>
      )}

      <div className="mt-10 border-t border-line pt-4">
        <FlagMenu kind="Externship" id={externship.id} what="this externship" spellOut />
      </div>
    </Page>
  );
}
