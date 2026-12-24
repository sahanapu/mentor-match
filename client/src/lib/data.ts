/**
 * One hook per table or view. Rows are live: when the server changes a row, the page redraws.
 *
 *   const { rows, isReady } = useProfiles();
 *
 * In `npm run dev` with no server running, the rows come from src/fixtures instead, so every
 * screen has something on it. The fixtures are not part of the built site.
 */
import { useTable } from 'spacetimedb/react';
import { tables } from '../module_bindings';

const sample = import.meta.env.DEV ? await import('../fixtures') : null;

export type Live<Row> = { rows: readonly Row[]; isReady: boolean };

function live<Row>([rows, isReady]: readonly [readonly Row[], boolean], sampleRows?: Row[]): Live<Row> {
  if (!isReady && sampleRows) return { rows: sampleRows, isReady: true };
  // Keep showing rows we already have while the connection comes back.
  return { rows, isReady: isReady || rows.length > 0 };
}

// Public tables: everyone gets every row.
export const useProfiles = () => live(useTable(tables.profile), sample?.profiles);
export const useInterests = () => live(useTable(tables.interest), sample?.interests);
export const useProfileInterests = () => live(useTable(tables.profile_interest), sample?.profileInterests);
export const useMentorSettings = () => live(useTable(tables.mentor_settings), sample?.mentorSettings);
export const useSlots = () => live(useTable(tables.availability_slot), sample?.slots);
export const useBadges = () => live(useTable(tables.badge), sample?.badges);
export const useCompetitions = () => live(useTable(tables.competition), sample?.competitions);
export const useExternships = () => live(useTable(tables.externship), sample?.externships);
export const useTracks = () => live(useTable(tables.track), sample?.tracks);
export const useTrackModules = () => live(useTable(tables.track_module), sample?.trackModules);

// Views: the server sends only the rows this person may see.
export const useMyAccount = () => live(useTable(tables.my_account), sample?.myAccount);
export const useRecommendations = () => live(useTable(tables.mentor_recommendations), sample?.recommendations);
export const useProfileDetails = () => live(useTable(tables.visible_profile_details), sample?.profileDetails);
export const useReviews = () => live(useTable(tables.visible_reviews), sample?.reviews);
export const useMyRequests = () => live(useTable(tables.my_requests), sample?.myRequests);
export const useMyBookings = () => live(useTable(tables.my_bookings), sample?.myBookings);
export const useMyMessages = () => live(useTable(tables.my_messages), sample?.myMessages);
export const useMySubmissions = () => live(useTable(tables.my_submissions), sample?.mySubmissions);
export const useHostSubmissions = () => live(useTable(tables.host_submissions), sample?.hostSubmissions);
export const useMyApplications = () => live(useTable(tables.my_applications), sample?.myApplications);
export const useCompanyApplications = () => live(useTable(tables.company_applications), sample?.companyApplications);
export const useQuizPrompts = () => live(useTable(tables.quiz_prompts), sample?.quizPrompts);
export const useMyQuizAttempts = () => live(useTable(tables.my_quiz_attempts), sample?.myQuizAttempts);

// Admin views: empty for everyone else.
export const useAdminUsers = () => live(useTable(tables.admin_users), sample?.adminUsers);
export const useAdminFlags = () => live(useTable(tables.admin_flags), sample?.adminFlags);
export const useAdminAudit = () => live(useTable(tables.admin_audit), sample?.adminAudit);
export const useAdminReports = () => live(useTable(tables.admin_reports), sample?.adminReports);
