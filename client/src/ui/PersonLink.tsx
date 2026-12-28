import type { ReactNode } from "react";
import { useMember } from "../lib/live";
import { Go } from "../lib/query";

const HALL = "/centers/mentorship";

/**
 * Someone's name, linked to their profile. Plain text when they left Atria.
 *
 *   <PersonLink id={post.authorId} />
 *   <PersonLink id={entry.studentId}>See their profile</PersonLink>
 */
export function PersonLink({
  id,
  children,
}: {
  id: bigint;
  children?: ReactNode;
}) {
  const { profileOf, nameOf, role } = useMember();
  const profile = profileOf(id);
  if(role==="Mentor")return <>{children??nameOf(id)}</>;
  if (!profile) return <>{nameOf(id)}</>;
  // Inside the hall the page is already loaded. From anywhere else it's a normal link.
  if (location.pathname.startsWith(HALL))
    return (
      <Go className="personLink" to={{ person: id }}>
        {children ?? profile.displayName}
      </Go>
    );
  return (
    <a className="personLink" href={`${HALL}?person=${id}`}>
      {children ?? profile.displayName}
    </a>
  );
}
