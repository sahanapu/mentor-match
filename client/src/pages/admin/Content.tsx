import { Link } from 'react-router';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Section } from '../../components/Section';
import { Table } from '../../components/ui/Table';
import { AdminPage } from '../../features/admin/AdminPage';
import { useCompetitions, useExternships, useReviews } from '../../lib/data';
import { showDeadline } from '../../lib/time';
import { useNames } from '../../lib/useMe';
import { useUnfinished } from '../../lib/useUnfinished';

/**
 * Starter for TASK-041. The server can delete reviews and edit profiles. It has no function yet
 * for removing a competition or an externship, so those are links only.
 */
export function AdminContent() {
  const reviews = useReviews().rows;
  const competitions = useCompetitions().rows;
  const externships = useExternships().rows;
  const nameOf = useNames();
  const unfinished = useUnfinished();

  return (
    <AdminPage title="Content">
      <Section title="Reviews">
        <Table
          caption="Reviews"
          columns={['Review', 'From', 'About', 'Action']}
          rows={reviews.map((review) => ({
            key: String(review.id),
            cells: [
              <span className="block max-w-md wrap-anywhere">
                {review.rating} of 5. {review.comment}
              </span>,
              nameOf(review.reviewerId),
              nameOf(review.revieweeId),
              <ConfirmButton
                action="Delete"
                question="Delete this review?"
                // TODO TASK-041: adminDeleteReview({ reviewId: review.id }).
                onConfirm={() => unfinished('admin_delete_review')}
              >
                <p>It is gone for good, and {nameOf(review.revieweeId)}’s rating changes to match.</p>
              </ConfirmButton>,
            ],
          }))}
        />
      </Section>
      <Section title="Listings">
        <Table
          caption="Competitions and externships"
          columns={['Title', 'Kind', 'From', 'Closes']}
          rows={[
            ...competitions.map((c) => ({ kind: 'Competition', path: 'competitions', by: c.hostId, ...c })),
            ...externships.map((e) => ({ kind: 'Externship', path: 'externships', by: e.companyId, ...e })),
          ].map((listing) => ({
            key: `${listing.kind}${listing.id}`,
            cells: [
              <Link to={`/${listing.path}/${listing.id}`} className="font-medium underline-offset-4 hover:underline">
                {listing.title}
              </Link>,
              listing.kind,
              nameOf(listing.by),
              showDeadline(listing.deadline),
            ],
          }))}
        />
      </Section>
    </AdminPage>
  );
}
