import { useSyncExternalStore } from "react";
import { centerSlugs } from "../places";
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
