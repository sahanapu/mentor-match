/** Setup after signing up: a few short steps, saved one at a time. */
import { useState, type ReactNode } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useLive } from "../lib/live";
import { Problem } from "../ui/Problem";
import { RolePicker } from "./AuthPanel";
import { useProfileDraft } from "./profileDraft";
import {
  GoalFields,
  MeetingFormatField,
  ResumeFields,
  SkillFields,
  StudyField,
} from "./ProfileFields";
import { addTags, MAX_TAGS } from "../lib/tags";
import { mentoringTopics } from "../lib/people";

const topics = [
  "Technology",
  "Business",
  "Design",
  "Healthcare",
  "Science",
  "Engineering",
  "Education",
  "Arts",
];

function Choices({
  items,
  selected,
  toggle,
}: {
  items: string[];
  selected: string[];
  toggle: (name: string) => void;
}) {
  return (
    <div className="setup-choices">
      {items.map((name) => (
        <button
          type="button"
          key={name}
          aria-pressed={selected.includes(name)}
          onClick={() => toggle(name)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

type Step = { title: string; body: ReactNode };

export function Onboarding() {
  const { profileReady } = useLive();
  return profileReady ? <Setup /> : <p role="status">Loading your profile…</p>;
}

function Setup() {
  const live = useLive();
  const form = useProfileDraft();
  const chooseRole = useReducer(reducers.chooseRole);
  const finish = useReducer(reducers.finishOnboarding);
  const { busy, error, setError, run } = useAction();
  const [processing, setProcessing] = useState(false);
  const [index, setIndex] = useState(0);
  const role = live.profile?.role.tag ?? "Student";
  const level = live.profile?.level.tag ?? "HighSchool";

  const [custom, setCustom] = useState("");
  const [other, setOther] = useState(false);
  const [customField, setCustomField] = useState(false);
  const steps: Step[] = [];
  if (live.me && !live.me.hasPassword) {
    steps.push({
      title: "Choose your role",
      body: (
        <RolePicker
          role={role}
          level={level}
          change={(role, level) =>
            void run(() =>
              chooseRole({ role: { tag: role }, level: { tag: level } }),
            )
          }
        />
      ),
    });
  }
  const { draft, set } = form;
  if (role === "Company") {
    steps.push({
      title: "Your company",
      body: (
        <label>
          Company name
          <input
            required
            maxLength={60}
            value={draft.displayName}
            onChange={(e) => set({ displayName: e.target.value })}
          />
        </label>
      ),
    });
  }
  if (role === "Mentor") {
    steps.push({
      title: "Your work",
      body: (
        <>
          <Choices
            items={[...topics, "Other"]}
            selected={[customField ? "Other" : draft.field]}
            toggle={(name) => {
              setCustomField(name === "Other");
              set({ field: name === "Other" ? "" : name });
            }}
          />
          {customField && (
            <label>
              Your field
              <input
                autoFocus
                required
                maxLength={60}
                value={draft.field}
                onChange={(e) => set({ field: e.target.value })}
              />
            </label>
          )}
          <label>
            Job title
            <input
              required
              maxLength={60}
              placeholder="Software engineer"
              value={draft.career}
              onChange={(e) => set({ career: e.target.value })}
            />
          </label>
          <SkillFields form={form} />
          <MeetingFormatField form={form} />
        </>
      ),
    });
  }
  const interestsIndex = steps.length;
  if (role !== "Company") {
    const options = [
      ...new Set([
        ...topics,
        "Artificial intelligence",
        "Computer science",
        "Data science",
        "Software engineering",
        "Machine learning",
        "Robotics",
        "Electronics",
        "Biology",
        "Human-computer interaction",
        "Environmental science",
        ...mentoringTopics,
        ...draft.interests,
      ]),
    ].filter((name) => name !== "Other");
    steps.push({
      title:
        role === "Mentor" ? "What can you mentor on?" : "What interests you?",
      body: (
        <>
          <p>
            {role === "Mentor"
              ? "Choose the subjects or next steps you can help someone with."
              : "Choose what you’d like to explore with a mentor."}
          </p>
          <p aria-live="polite">
            Choose at least 3 · {draft.interests.length} selected
          </p>
          <Choices
            items={[...options, "Other"]}
            selected={other ? [...draft.interests, "Other"] : draft.interests}
            toggle={(name) => {
              if (name === "Other") {
                setOther(!other);
                setCustom("");
                return;
              }
              set({
                interests: draft.interests.includes(name)
                  ? draft.interests.filter((i) => i !== name)
                  : addTags(draft.interests, [name]),
              });
            }}
          />
          {other && (
            <label>
              Your interest
              <input
                autoFocus
                maxLength={40}
                placeholder="e.g. Architecture"
                value={custom}
                onChange={(e) => setCustom(e.target.value)}
              />
            </label>
          )}
        </>
      ),
    });
  }
  if (role === "Student") {
    steps.push(
      {
        title: "What do you want to work toward?",
        body: (
          <>
            <StudyField form={form} />
            <GoalFields form={form} role={role} />
          </>
        ),
      },
      {
        title: "Skills and experience (optional)",
        body: (
          <>
            <SkillFields form={form} />
            <ResumeFields form={form} onBusy={setProcessing} />
          </>
        ),
      },
    );
  }
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;

  async function next() {
    if (index === interestsIndex && role !== "Company") {
      const name = custom.trim();
      if (name.toLowerCase() === "other")
        throw new Error("Enter a specific interest.");
      if (name && name.length < 2)
        throw new Error("Use at least two characters.");
      if (name && draft.interests.length >= MAX_TAGS)
        throw new Error("Remove an interest to add another.");
      const interests = addTags(draft.interests, [name]);
      if (interests.length < 3)
        throw new Error("Choose at least three interests.");
      await form.save({ ...draft, interests });
      setCustom("");
      setOther(false);
    } else {
      if (
        role === "Mentor" &&
        !draft.field.trim() &&
        index === interestsIndex - 1
      )
        throw new Error("Choose a field.");
      await form.save();
    }
    if (last) await finish();
  }
  return (
    <form
      className="setup-flow"
      onSubmit={(e) => {
        e.preventDefault();
        // The dashboard opens when the saved profile is marked complete.
        void run(next, () => !last && setIndex(index + 1));
      }}
    >
      <progress
        max={steps.length}
        value={index + 1}
        aria-label={`Step ${index + 1} of ${steps.length}`}
      />
      <h1>{step.title}</h1>
      <div className="setup-body" key={index}>
        {step.body}
      </div>
      <Problem text={error} />
      <div className="row">
        {index > 0 ? (
          <button
            type="button"
            disabled={busy || processing}
            onClick={() => {
              setError("");
              setIndex(index - 1);
            }}
          >
            Back
          </button>
        ) : (
          <span />
        )}
        <button className="primary" disabled={busy || processing}>
          {busy
            ? "Saving…"
            : last &&
                role === "Student" &&
                !draft.resume &&
                !draft.skills.length
              ? "Skip for now"
              : last
                ? "Finish"
                : "Next"}
        </button>
      </div>
    </form>
  );
}
