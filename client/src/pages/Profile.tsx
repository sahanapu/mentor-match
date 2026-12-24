import { Link, useParams } from 'react-router';
import { BadgeList } from '../components/BadgeList';
import { DataGate } from '../components/DataGate';
import { FlagMenu } from '../components/FlagMenu';
import { NotFoundHere } from '../components/NotFoundHere';
import { Page } from '../components/Page';
import { Section } from '../components/Section';
import { buttonClass } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { Rating } from '../components/ui/Rating';
import { interestsByUser, LEVELS, openSlots } from '../features/mentors/mentors';
import {
  useInterests,
  useMentorSettings,
  useProfileDetails,
  useProfileInterests,
  useProfiles,
  useReviews,
  useSlots,
} from '../lib/data';
import { showDay, showTime } from '../lib/time';
import { useNames } from '../lib/useMe';

/**
 * Starter for TASK-017, TASK-037 and TASK-048. Everything here is read live. The bio and goals
 * come from a view that leaves them out when this visitor may not see them.
 */
export function Profile() {
  const { id } = useParams();
  const { rows: profiles, isReady } = useProfiles();
  const profile = profiles.find((p) => String(p.userId) === id);
  const details = useProfileDetails().rows.find((d) => d.userId === profile?.userId);
  const interests = interestsByUser(useInterests().rows, useProfileInterests().rows);
  const settings = useMentorSettings().rows.find((s) => s.userId === profile?.userId);
  const slots = useSlots().rows;
  const reviews = useReviews().rows.filter((review) => review.revieweeId === profile?.userId);
  const nameOf = useNames();

  if (!profile) {
    return (
      <Page title="Profile">
        <DataGate isReady={isReady} what="this profile">
          <NotFoundHere what="person" to="/mentors" back="See all mentors" />
        </DataGate>
      </Page>
    );
  }

  const isMentor = profile.role.tag === 'Mentor';
  const firstName = profile.displayName.split(' ')[0];
  const nextTimes = openSlots(slots, profile.userId).slice(0, 3);

  return (
    <Page title={profile.displayName}>
      <p className="mt-2 text-lg text-muted">
        {[profile.field, profile.org, LEVELS[profile.level.tag]].filter(Boolean).join(', ')}
      </p>
      <div className="mt-4">
        <BadgeList userId={profile.userId} />
      </div>

      <div className="mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-16">
        <div>
          <p className="font-heading text-2xl leading-snug">{profile.headline}</p>
          {details?.bio && <p className="mt-4 max-w-prose whitespace-pre-line">{details.bio}</p>}
          {details?.careerGoals && (
            <>
              <h2 className="mt-8 text-xl">Working toward</h2>
              <p className="mt-2 max-w-prose whitespace-pre-line">{details.careerGoals}</p>
            </>
          )}
          <ul aria-label="Interests" className="mt-6 flex flex-wrap gap-2 text-sm">
            {interests.get(profile.userId)?.map((interest) => (
              <li key={interest} className="rounded-full bg-primary-soft px-3 py-1 first-letter:uppercase">
                {interest}
              </li>
            ))}
          </ul>
        </div>

        {isMentor && (
          <Card className="self-start">
            {settings?.accepting ? (
              <>
                <h2 className="text-xl">Next open times</h2>
                {nextTimes.length > 0 ? (
                  <ul className="mt-2 space-y-1">
                    {nextTimes.map((slot) => (
                      <li key={slot.id}>{showTime(slot.startsAt)}</li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-2 text-muted">None posted yet. You can still send a request.</p>
                )}
                <Link to={`/request/${profile.userId}`} className={`${buttonClass()} mt-5 w-full`}>
                  Write to {firstName}
                </Link>
              </>
            ) : (
              <>
                <h2 className="text-xl">Not taking requests</h2>
                <p className="mt-2 text-muted">{firstName} has enough students for now.</p>
                <Link to="/mentors?open=1" className={`${buttonClass('secondary')} mt-5 w-full`}>
                  See who is free
                </Link>
              </>
            )}
          </Card>
        )}
      </div>

      <Section title="Reviews" action={<Rating x10={profile.avgRatingX10} />}>
        {reviews.length === 0 && <p className="text-muted">Reviews show up here after a session.</p>}
        <ul className="divide-y divide-line">
          {reviews.map((review) => (
            <li key={review.id} className="py-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p>
                  <span className="font-medium">{nameOf(review.reviewerId)}</span>{' '}
                  <span className="text-muted">
                    gave {review.rating} out of 5 on {showDay(review.createdAt)}
                  </span>
                </p>
                <FlagMenu kind="Review" id={review.id} what="this review" />
              </div>
              <p className="mt-1 max-w-prose wrap-anywhere">{review.comment}</p>
            </li>
          ))}
        </ul>
      </Section>

      <div className="mt-8 border-t border-line pt-4">
        <FlagMenu kind="User" id={profile.userId} what="this profile" spellOut />
      </div>
    </Page>
  );
}
