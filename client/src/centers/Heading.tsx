/** A building's title, with the matching settings where people are ranked by them. */
import { useState } from "react";
import { Settings2 } from "lucide-react";
import { ProfileForm } from "../account/ProfileForm";
import { useMember } from "../lib/live";
import { Modal } from "../ui/Modal";

export function Heading({
  title,
  matching = false,
}: {
  title: string;
  matching?: boolean;
}) {
  const { role } = useMember();
  const [open, setOpen] = useState(false);
  return (
    <div className="heading">
      <h1>{title}</h1>
      {matching && (role === "Student" || role === "Mentor") && (
        <button onClick={() => setOpen(true)}>
          <Settings2 aria-hidden="true" /> Matching settings
        </button>
      )}
      {open && (
        <Modal close={() => setOpen(false)}>
          <h2>Matching settings</h2>
          <p>
            {role === "Student"
              ? "We compare these with each mentor. Your résumé stays private."
              : "Students are matched with you on these."}
          </p>
          <ProfileForm matching done={() => setOpen(false)} />
        </Modal>
      )}
    </div>
  );
}
