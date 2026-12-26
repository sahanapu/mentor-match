/** Setup after signing up: a few short steps, saved one at a time. */
import { useState, type ReactNode } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { useLive } from "../lib/live";
import { Problem } from "../ui/Problem";
import { RolePicker } from "./AuthPanel";
import { useProfileDraft } from "./profileDraft";
import { AboutFields, GoalFields, MatchFields } from "./ProfileFields";
import { SlotEditor } from "./SlotEditor";

type Step = { title: string; text: string; body: ReactNode };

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
  const [index, setIndex] = useState(0);
  const role = live.profile?.role.tag ?? "Student";
  const level = live.profile?.level.tag ?? "HighSchool";

  const about: Step = {
    title: role === "Company" ? "About your company" : "About you",
    text: "This is what other members see.",
    body: (
      <>
        {/* Someone who came in with Google or Apple has not picked a role yet. */}
        {live.me && !live.me.hasPassword && (
          <RolePicker
            role={role}
            level={level}
            change={(role, level) =>
              void run(() =>
                chooseRole({ role: { tag: role }, level: { tag: level } }),
              )
            }
          />
        )}
        <AboutFields form={form} role={role} />
      </>
    ),
  };
  const match: Step = {
    title: "Interests and skills",
    text:
      role === "Student"
        ? "We use these to find mentors who fit you."
        : "We use these to match you with students.",
    body: <MatchFields form={form} role={role} />,
  };
  const goals: Step = {
    title: "Your goals",
    text: "Mentors read this when you ask for help.",
    body: <GoalFields form={form} role={role} />,
  };
  const times: Step = {
    title: "When you're free",
    text: "Students book sessions in the times you open.",
    body: <SlotEditor />,
  };
  const steps =
    role === "Student"
      ? [about, match, goals]
      : role === "Mentor"
        ? [about, match, times]
        : [about];
  const step = steps[Math.min(index, steps.length - 1)];
  const last = index >= steps.length - 1;

  async function next() {
    if (step === match && !form.draft.interests.length)
      throw new Error("Add at least one interest.");
    await form.save();
    if (last) await finish();
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        // After the last step the campus sees the finished profile and moves on.
        void run(next, () => !last && setIndex(index + 1));
      }}
    >
      <progress
        max={steps.length}
        value={index + 1}
        aria-label={`Step ${index + 1} of ${steps.length}`}
      />
      <h3>{step.title}</h3>
      <p>{step.text}</p>
      {step.body}
      <Problem text={error} />
      <div className="row">
        {index > 0 ? (
          <button
            type="button"
            disabled={busy}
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
        <button className="primary" disabled={busy}>
          {busy ? "Saving…" : last ? "Finish" : "Next"}
        </button>
      </div>
    </form>
  );
}
