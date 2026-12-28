import {inappropriate,moderationMessage} from "../lib/moderation";
/** The profile form's values, shared by onboarding, My Profile and Matching settings. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { MeetingFormat } from "../module_bindings/types";
import { useLive, type Live } from "../lib/live";

function start(live: Live) {
  const { profile, detail, resume } = live;
  const tags = (kind: "Interest" | "Skill") =>
    profile ? live.tagsOf(profile.userId, kind) : [];
  return {
    displayName: profile?.displayName ?? "",
    headline: profile?.headline ?? "",
    field: profile?.field ?? "",
    org: profile?.org ?? "",
    career: profile?.career ?? "",
    format: (profile?.format.tag ?? "Remote") as MeetingFormat["tag"],
    bio: detail?.bio ?? "",
    careerGoals: detail?.careerGoals ?? "",
    project: detail?.project ?? "",
    shareBio: detail?.bioVisibility?.tag !== "Private",
    shareGoals: detail?.goalsVisibility?.tag === "Public",
    interests: tags("Interest"),
    skills: tags("Skill"),
    resume: resume?.text ?? "",
    resumeFile: resume?.fileName ?? "",
  };
}
export type Draft = ReturnType<typeof start>;

const visibility = (shared: boolean) =>
  shared ? ({ tag: "Public" } as const) : ({ tag: "Private" } as const);

export function useProfileDraft() {
  const live = useLive();
  const [saved, setSaved] = useState(() => start(live));
  const [draft, setDraft] = useState(saved);
  const updateProfile = useReducer(reducers.updateProfile);
  const setTags = useReducer(reducers.setTags);
  const saveResume = useReducer(reducers.saveResume);
  async function save(values = draft) {
    const same = (key: keyof Draft) =>
      JSON.stringify(values[key]) === JSON.stringify(saved[key]);

    // Check all steps before the first of several separate reducer calls.
    if(Object.values(values).flat().some(v=>typeof v==="string"&&inappropriate(v)))throw new Error(moderationMessage);
    await updateProfile({
      input: {
        displayName: values.displayName,
        headline: values.headline,
        field: values.field,
        org: values.org,
        career: values.career,
        format: { tag: values.format },
        bio: values.bio,
        careerGoals: values.careerGoals,
        project: values.project,
        bioVisibility: visibility(values.shareBio),
        goalsVisibility: visibility(values.shareGoals),
      },
    });
    if (!same("interests"))
      await setTags({ kind: { tag: "Interest" }, names: values.interests });
    if (!same("skills"))
      await setTags({ kind: { tag: "Skill" }, names: values.skills });
    if (!same("resume"))
      await saveResume({ fileName: values.resumeFile, text: values.resume });
    setDraft(values);
    setSaved(values);
  }
  const set = (change: Partial<Draft>) =>
    setDraft((old) => ({ ...old, ...change }));
  return { draft, set, save };
}
export type ProfileDraft = ReturnType<typeof useProfileDraft>;
