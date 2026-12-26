/** The parts of the profile form. Onboarding shows one part per step. */
import { useState } from "react";
import { messageOf } from "../lib/action";
import { useLive } from "../lib/live";
import { findSkills, MAX_TEXT, readResume } from "../lib/resume";
import { addTags } from "../lib/tags";
import type { MeetingFormat } from "../module_bindings/types";
import { TagInput } from "../ui/TagInput";
import type { ProfileDraft } from "./profileDraft";

type Props = { form: ProfileDraft; role: string };
type TextKey = "displayName" | "headline" | "field" | "org" | "career";

export function AboutFields({ form: { draft, set }, role }: Props) {
  const student = role === "Student";
  const text = (
    key: TextKey,
    label: string,
    max: number,
    placeholder: string,
    required = false,
  ) => (
    <label>
      {label}
      <input
        value={draft[key]}
        maxLength={max}
        placeholder={placeholder}
        required={required}
        onChange={(e) => set({ [key]: e.target.value })}
      />
    </label>
  );
  return (
    <>
      {text(
        "displayName",
        role === "Company" ? "Company name" : "Name",
        60,
        "",
        true,
      )}
      {text(
        "headline",
        "Headline",
        80,
        student
          ? "Junior building an app for bus riders"
          : "What you do, in a line",
      )}
      {role !== "Company" &&
        text("org", student ? "School" : "Organization", 80, "", true)}
      {text(
        "field",
        student ? "What you're studying" : "Field",
        60,
        "Healthcare, robotics, finance…",
        !student,
      )}
      {role === "Mentor" && (
        <>
          {text("career", "Job title", 60, "Software engineer", true)}
          <label>
            How you like to meet
            <select
              value={draft.format}
              onChange={(e) =>
                set({ format: e.target.value as MeetingFormat["tag"] })
              }
            >
              <option value="Remote">Remote</option>
              <option value="Hybrid">Hybrid</option>
              <option value="InPerson">In person</option>
            </select>
          </label>
        </>
      )}
      <label>
        {student ? "About you" : "Bio"}
        <textarea
          rows={3}
          maxLength={1000}
          value={draft.bio}
          required={!student}
          onChange={(e) => set({ bio: e.target.value })}
        />
      </label>
    </>
  );
}

export function MatchFields({ form: { draft, set }, role }: Props) {
  const live = useLive();
  const [status, setStatus] = useState("");
  const names = live.interests.map((interest) => interest.name);
  async function pick(file?: File) {
    if (!file) return;
    setStatus("Reading your résumé…");
    try {
      const resume = await readResume(file);
      const found = findSkills(resume, names);
      const skills = addTags(draft.skills, found);
      set({ resume, resumeFile: file.name, skills });
      const added = skills.length - draft.skills.length;
      setStatus(
        added
          ? `Read ${file.name} and added ${added} ${added === 1 ? "skill" : "skills"}. Check below.`
          : `Read ${file.name}. Add your skills below.`,
      );
    } catch (error) {
      setStatus(messageOf(error));
    }
  }
  return (
    <>
      {role === "Student" && (
        <label>
          Résumé · PDF or TXT, only you can see it
          <input
            type="file"
            accept=".pdf,.txt"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <small role="status">{status || draft.resumeFile}</small>
        </label>
      )}
      <TagInput
        label="Interests"
        hint="Type one and press Enter"
        value={draft.interests}
        known={names}
        change={(interests) => set({ interests })}
      />
      <TagInput
        label="Skills"
        hint="Python, public speaking, Figma…"
        value={draft.skills}
        known={names}
        change={(skills) => set({ skills })}
      />
      {role === "Student" && (
        <details>
          <summary>Résumé text</summary>
          <textarea
            aria-label="Résumé text"
            rows={6}
            maxLength={MAX_TEXT}
            value={draft.resume}
            placeholder="Paste your résumé here if you don't have a file."
            onChange={(e) => set({ resume: e.target.value })}
          />
        </details>
      )}
    </>
  );
}

export function GoalFields({ form: { draft, set } }: Props) {
  return (
    <>
      <label>
        Career goals
        <textarea
          rows={2}
          maxLength={500}
          value={draft.careerGoals}
          placeholder="I want to be a software engineer or a data scientist."
          onChange={(e) => set({ careerGoals: e.target.value })}
        />
      </label>
      <label>
        What are you working on?
        <textarea
          rows={3}
          maxLength={800}
          value={draft.project}
          placeholder="A class project, a club, a question you can't stop thinking about…"
          onChange={(e) => set({ project: e.target.value })}
        />
      </label>
      <label className="check">
        <input
          type="checkbox"
          checked={draft.shareGoals}
          onChange={(e) => set({ shareGoals: e.target.checked })}
        />
        Show these to everyone. Otherwise only mentors you ask can see them.
      </label>
    </>
  );
}

export function ShareBio({ form: { draft, set } }: { form: ProfileDraft }) {
  return (
    <label className="check">
      <input
        type="checkbox"
        checked={draft.shareBio}
        onChange={(e) => set({ shareBio: e.target.checked })}
      />
      Show my bio to other members
    </label>
  );
}
