import { Mic, Square, Upload } from "lucide-react";
/** The parts of the profile form. Onboarding shows one part per step. */
import { useState, useEffect, useRef } from "react";
import { messageOf } from "../lib/action";
import { useLive } from "../lib/live";
import { mentoringTopics } from "../lib/people";
import { findSkills, MAX_TEXT, readResume } from "../lib/resume";
import { addTags } from "../lib/tags";
import type { MeetingFormat } from "../module_bindings/types";
import { TagInput } from "../ui/TagInput";
import type { ProfileDraft } from "./profileDraft";

type Props = { form: ProfileDraft; role: string };
type TextKey = "displayName" | "headline" | "field" | "org" | "career";

export function AboutFields({ form, role }: Props) {
  const { draft, set } = form;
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
      {role === "Company" ? (
        text("field", "Field", 60, "Industry", true)
      ) : (
        <StudyField form={form} />
      )}
      {role === "Mentor" && (
        <>
          {text("career", "Job title", 60, "Software engineer", true)}
          <MeetingFormatField form={form} />
        </>
      )}
      <label>
        {student ? "About you" : role === "Mentor" ? "About me" : "Bio"}
        <textarea
          rows={3}
          maxLength={1000}
          placeholder={
            role === "Mentor"
              ? "What do you work on? What could a student bring to your first meeting?"
              : undefined
          }
          aria-label={role === "Mentor" ? "About me" : undefined}
          value={draft.bio}
          required={!student}
          onChange={(e) => set({ bio: e.target.value })}
        />
      </label>
    </>
  );
}

export function MeetingFormatField({
  form: { draft, set },
}: {
  form: ProfileDraft;
}) {
  return (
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
  );
}

const fields = [
  "Computer science",
  "Data science",
  "Artificial intelligence",
  "Cybersecurity",
  "Engineering",
  "Robotics",
  "Mathematics",
  "Physics",
  "Biology",
  "Chemistry",
  "Environmental science",
  "Medicine",
  "Public health",
  "Psychology",
  "Business",
  "Finance",
  "Economics",
  "Marketing",
  "Design",
  "Arts",
  "Media",
  "Education",
  "Law",
  "Public policy",
  "Humanities",
  "Exploring options",
];
export function StudyField({ form: { draft, set } }: { form: ProfileDraft }) {
  const [custom, choose] = useState(
    !!draft.field && !fields.includes(draft.field),
  );
  return (
    <label>
      Field
      <select
        required
        value={custom ? "Other" : draft.field}
        onChange={(e) => {
          choose(e.target.value === "Other");
          set({ field: e.target.value === "Other" ? "" : e.target.value });
        }}
      >
        <option value="">Choose a field</option>
        {fields.map((field) => (
          <option key={field}>{field}</option>
        ))}
        <option>Other</option>
      </select>
      {custom && (
        <input
          aria-label="Other field"
          required
          maxLength={60}
          value={draft.field}
          onChange={(e) => set({ field: e.target.value })}
        />
      )}
    </label>
  );
}

type Speech = {
  start(): void;
  abort(): void;
  stop(): void;
  onresult: (event: {
    results: ArrayLike<ArrayLike<{ transcript: string }>>;
  }) => void;
  onend: () => void;
  onerror: () => void;
};

export function ResumeFields({
  form: { draft, set },
  onBusy,
}: {
  form: ProfileDraft;
  onBusy?: (busy: boolean) => void;
}) {
  const browser = window as Window & {
    SpeechRecognition?: new () => Speech;
    webkitSpeechRecognition?: new () => Speech;
  };
  const Recognition =
    browser.SpeechRecognition ?? browser.webkitSpeechRecognition;
  const fileInput = useRef<HTMLInputElement>(null);
  const active = useRef<Speech | null>(null);
  useEffect(
    () => () => {
      active.current?.abort();
    },
    [],
  );
  function dictate() {
    if (active.current) {
      active.current.stop();
      return;
    }
    if (!Recognition) return;
    const speech = new Recognition();
    active.current = speech;
    speech.onresult = (event) => {
      const words = event.results[0][0].transcript;
      set({
        resume: [draft.resume, words]
          .filter(Boolean)
          .join(" ")
          .slice(0, MAX_TEXT),
        resumeFile: "",
      });
      setStatus("");
    };
    speech.onerror = () =>
      setStatus("Couldn’t hear you. Try again or type below.");
    speech.onend = () => {
      onBusy?.(false);
      active.current = null;
      setListening(false);
    };
    try {
      speech.start();
      onBusy?.(true);
      setListening(true);
      setStatus("Listening…");
    } catch {
      active.current = null;
      setStatus("Dictation unavailable. Type below.");
    }
  }
  const [listening, setListening] = useState(false);
  const live = useLive();
  const [status, setStatus] = useState("");
  const names = live.interests.map((interest) => interest.name);
  async function pick(file?: File) {
    if (!file) return;
    onBusy?.(true);
    setStatus("Reading your résumé…");
    try {
      const resume = await readResume(file);
      const found = findSkills(resume, names);
      const skills = addTags(draft.skills, found);
      set({ resume, resumeFile: file.name, skills });
      setStatus("");
    } catch (error) {
      setStatus(messageOf(error));
    } finally {
      onBusy?.(false);
    }
  }
  const reading = status === "Reading your résumé…";
  return (
    <>
      <input
        style={{ display: "none" }}
        ref={fileInput}
        type="file"
        accept=".pdf,.txt"
        onChange={(e) => {
          void pick(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
      <div className="resume-actions">
        <button
          type="button"
          className="primary resume-upload"
          title="Upload PDF or TXT"
          disabled={reading || listening}
          onClick={() => fileInput.current?.click()}
        >
          <Upload size={18} aria-hidden="true" />
          <span>{draft.resumeFile || "Upload résumé"}</span>
        </button>
        {Recognition && (
          <button
            type="button"
            className="primary resume-mic"
            disabled={reading}
            aria-pressed={listening}
            aria-label={listening ? "Stop dictation" : "Dictate experience"}
            title={listening ? "Stop dictation" : "Dictate experience"}
            onClick={dictate}
          >
            {listening ? (
              <Square size={16} fill="currentColor" />
            ) : (
              <Mic size={19} />
            )}
          </button>
        )}
      </div>
      <label>
        <textarea
          aria-label="Experience"
          rows={4}
          placeholder={
            "Fill this with your hobbies or anything you’ve done!\n\nI make cereal every day! I play soccer with my friends, and sometimes I help my little brother with his homework."
          }
          maxLength={MAX_TEXT}
          readOnly={listening}
          value={draft.resume}
          onChange={(e) => set({ resume: e.target.value, resumeFile: "" })}
        />
      </label>
      {status && <small role="status">{status}</small>}
    </>
  );
}

export function MatchFields({ form, role }: Props) {
  const { draft, set } = form;
  const names = useLive().interests.map((i) => i.name);
  const mentor = role === "Mentor";
  return (
    <>
      {role === "Student" && (
        <>
          <h3>Résumé</h3>
          <ResumeFields form={form} />
        </>
      )}
      <TagInput
        label={mentor ? "Mentoring topics" : "Interests"}
        hint={
          mentor
            ? "Research, PhD applications, portfolio review…"
            : "Type one and press Enter"
        }
        value={draft.interests}
        known={[...new Set([...mentoringTopics, ...names])]}
        change={(interests) => set({ interests })}
      />
      <SkillFields form={form} />
    </>
  );
}

export function SkillFields({ form: { draft, set } }: { form: ProfileDraft }) {
  const names = useLive().interests.map((i) => i.name);
  return (
    <TagInput
      label="Skills"
      hint="Python, public speaking, Figma…"
      value={draft.skills}
      known={names}
      change={(skills) => set({ skills })}
    />
  );
}

export function GoalFields({ form: { draft, set } }: Props) {
  return (
    <>
      <label>
        Career path
        <select
          required
          value={draft.careerGoals}
          onChange={(e) => set({ careerGoals: e.target.value })}
        >
          <option value="">Choose a career path</option>
          {Array.from(
            new Set(
              [
                "Software engineering",
                "Data analytics",
                "Machine learning",
                "Cybersecurity",
                "Robotics engineering",
                "Product design",
                "Medical practice",
                "Scientific research",
                "Business management",
                "Finance",
                "Education",
                "Public policy",
                "Creative arts",
                "Exploring options",
                draft.careerGoals,
              ].filter(Boolean),
            ),
          ).map((goal) => (
            <option key={goal}>{goal}</option>
          ))}
        </select>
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
