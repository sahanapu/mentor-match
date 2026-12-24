import type { Profile } from '../module_bindings/types';
import { useMyAccount, useProfiles } from './data';

/** Who is signed in. `account` is undefined when nobody is. TASK-013 may fold this into useAuth(). */
export function useMe() {
  const { rows, isReady } = useMyAccount();
  const account = rows[0];
  const profile = useProfiles().rows.find((p) => p.userId === account?.id);
  return { account, profile, isReady };
}

/** Looks up display names: `const nameOf = useNames(); nameOf(request.mentorId)`. */
export function useNames() {
  const profiles = useProfiles().rows;
  return (userId: bigint) => profiles.find((p: Profile) => p.userId === userId)?.displayName ?? 'Someone';
}
