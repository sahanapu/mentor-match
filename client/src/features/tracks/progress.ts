import { useMyQuizAttempts, useTrackModules } from '../../lib/data';

/** The lessons in one track, in order, and which of them this person has passed. */
export function useLessons(trackId: bigint | undefined) {
  const lessons = useTrackModules()
    .rows.filter((lesson) => lesson.trackId === trackId)
    .sort((a, b) => a.position - b.position);
  const passed = new Set(
    useMyQuizAttempts()
      .rows.filter((attempt) => attempt.passed)
      .map((attempt) => attempt.moduleId),
  );
  return { lessons, passed };
}
