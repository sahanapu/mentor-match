import { useBadges } from '../lib/data';
import { Badge } from './ui/Badge';

/** What this person has earned: finished tracks in green, competition places in orange. */
export function BadgeList({ userId }: { userId: bigint }) {
  const badges = useBadges().rows.filter((badge) => badge.userId === userId);
  if (badges.length === 0) return null;
  return (
    <ul aria-label="Badges" className="flex flex-wrap gap-2">
      {badges.map(({ id, kind, label }) => (
        <li key={id}>
          <Badge tone={kind.tag === 'TrackComplete' ? 'success' : 'accent'}>{label}</Badge>
        </li>
      ))}
    </ul>
  );
}
