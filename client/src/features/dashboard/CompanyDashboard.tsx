import { Link } from 'react-router';
import { EmptyState } from '../../components/EmptyState';
import { Section } from '../../components/Section';
import { buttonClass } from '../../components/ui/Button';
import { useCompanyApplications, useExternships } from '../../lib/data';
import { showDeadline } from '../../lib/time';

/** A company's externships, with how many applications each one still needs an answer for. */
export function CompanyDashboard({ me }: { me: bigint }) {
  const externships = useExternships().rows.filter((externship) => externship.companyId === me);
  const waiting = useCompanyApplications().rows.filter((application) => application.status.tag === 'Submitted');

  return (
    <Section
      title="Your externships"
      action={
        <Link to="/externships" className={buttonClass('secondary', 'sm')}>
          Post an externship
        </Link>
      }
    >
      {externships.length === 0 && (
        <EmptyState>You haven’t posted anything yet. A project of three or four weeks is a good first one.</EmptyState>
      )}
      <ul className="divide-y divide-line">
        {externships.map((externship) => {
          const count = waiting.filter((application) => application.externshipId === externship.id).length;
          return (
            <li key={externship.id} className="flex flex-wrap items-center justify-between gap-3 py-5">
              <div>
                <h3 className="text-lg">{externship.title}</h3>
                <p className="text-muted">Closes: {showDeadline(externship.deadline)}</p>
              </div>
              <Link
                to={`/externships/${externship.id}`}
                className={buttonClass(count > 0 ? 'primary' : 'secondary', 'sm')}
              >
                {count > 0 ? `Review ${count} waiting` : 'Open'}
              </Link>
            </li>
          );
        })}
      </ul>
    </Section>
  );
}
