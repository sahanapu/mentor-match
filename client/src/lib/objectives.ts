import { useEffect, useSyncExternalStore } from "react";
import { asMember, useLive } from "./live";
import { counts, levelFor } from "./progress";
import { centerSlugs, places } from "../places";
export const objectives = [
  [
    ["Visit Mentorship Hall", ""],
    ["Open a mentor profile", "?sample=demo-1"],
    ["Check your requests", "?tab=requests"],
  ],
  [
    ["Explore competitions", ""],
    ["Read a challenge brief", "?demo=demo-1"],
    ["Browse hackathons", "?tab=hackathons"],
  ],
  [
    ["Check your calendar", ""],
    ["Open Messages", "?tab=messages"],
    ["Visit the group forum", "?tab=forum"],
  ],
  [
    ["Browse professors", "?tab=professors"],
    ["Check saved professors", "?tab=saved"],
    ["Explore the email hub", "?tab=messages"],
  ],
];
export function destination(i: number, j: number) {
  return "/centers/" + centerSlugs[i] + objectives[i][j][1];
}
export function objective(i: number, search: string) {
  const q = new URLSearchParams(search),
    tab = q.get("tab") || "";
  if (i === 0 && (q.has("sample") || q.has("item"))) return 1;
  if (i === 1 && (q.has("demo") || q.has("item"))) return 1;
  if (!tab) return 0;
  return objectives[i].findIndex(
    ([, suffix]) =>
      suffix === "?tab=" + tab ||
      (!suffix && tab === ["discover", "explore", "meetings", "professors"][i]),
  );
}
function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener("atria-progress", cb);
  return () => {
    window.removeEventListener("storage", cb);
    window.removeEventListener("atria-progress", cb);
  };
}
export function useRecord(
  id: bigint | undefined,
  name: string,
): Record<string, number> {
  const raw = useSyncExternalStore(subscribe, () =>
    localStorage.getItem("atria-" + name + "-" + id),
  );
  return JSON.parse(raw || "{}");
}
export function record(id: bigint, name: string, keys: string[]) {
  const key = "atria-" + name + "-" + id;
  const data = JSON.parse(localStorage.getItem(key) || "{}");
  let changed = false;
  for (const k of keys)
    if (!data[k]) {
      data[k] = Date.now();
      changed = true;
    }
  if (changed) {
    localStorage.setItem(key, JSON.stringify(data));
    window.dispatchEvent(new Event("atria-progress"));
  }
  return changed;
}

export function useObjective(index: number, action: number) {
  const live = useLive();
  const id = live.me?.id;
  const done = useRecord(id, "objectives");
  useEffect(() => {
    if (
      action < 0 ||
      id === undefined ||
      !live.profile?.onboarded ||
      done[index + "-" + action]
    )
      return;
    const member = asMember(live);
    if (!member || !record(id, "objectives", [index + "-" + action])) return;
    const earned = counts(member)[index];
    const before = objectives[index].filter(
      (_, j) => done[index + "-" + j],
    ).length;
    const upgraded =
      levelFor(Math.max(earned, before + 1)) >
      levelFor(Math.max(earned, before));
    window.dispatchEvent(
      new CustomEvent("atria-award", {
        detail: {
          label: objectives[index][action][0],
          building: places[index],
          upgraded,
        },
      }),
    );
  }, [index, action, id, live, done]);
}
