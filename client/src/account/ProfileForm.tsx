import { MentorProfile } from "./MentorProfile";

import { useState } from "react";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { Problem } from "../ui/Problem";
import { useProfileDraft } from "./profileDraft";
import {
  AboutFields,
  GoalFields,
  MatchFields,
  ShareBio,
  StudyField,
} from "./ProfileFields";

type Props = { matching?: boolean; done?: () => void };

/** The whole profile on one page. `matching` shows only the parts that change your matches. */
export function ProfileForm(props: Props) {
  const { profileReady, role } = useMember();
  if (profileReady && role === "Mentor" && !props.matching)
    return <MentorProfile done={props.done} />;
  return profileReady ? (
    <Form {...props} />
  ) : (
    <p role="status">Loading your profile…</p>
  );
}

function Form({ matching = false, done }: Props) {
  const { role } = useMember();
  const form = useProfileDraft();
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  return (
    <form
      onChange={() => setSaved(false)}
      onSubmit={(e) => {
        e.preventDefault();
        void run(form.save, () => {
          setSaved(true);
          done?.();
        });
      }}
    >
      {!matching && (
        <>
          <AboutFields form={form} role={role} />
          <ShareBio form={form} />
        </>
      )}
      {matching && role === "Student" && <StudyField form={form} />}
      {role !== "Company" && <MatchFields form={form} role={role} />}
      {role === "Student" && <GoalFields form={form} role={role} />}
      <Problem text={error} />
      <button className="dark primary" disabled={busy}>
        {busy
          ? "Saving…"
          : matching
            ? "Save and update matches"
            : "Save changes"}
      </button>
      {saved && <small role="status">Saved.</small>}
    </form>
  );
}
