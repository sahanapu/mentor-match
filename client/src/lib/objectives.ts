/** Small first steps in each building. Finishing one grows the building on the campus. */
import { useEffect } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import type { MarkKind } from "../module_bindings/types";
import { asMember, useLive, type Live } from "./live";
import { centerSlugs } from "../places";
export const objectives = [
  [
    ["Visit Mentorship Hall", ""],
    ["Open a mentor profile", "?item="],
    ["Check your requests", "?tab=requests"],
  ],
  [
    ["Explore competitions", ""],
    ["Read a challenge brief", "?item="],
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
/** Where an objective is done. The two that need a mentor or a challenge open the first one. */
export function destination(
  i: number,
  j: number,
  live: Pick<Live, "profiles" | "competitions">,
) {
  const page = "/centers/" + centerSlugs[i];
  const query = objectives[i][j][1];
  if (query !== "?item=") return page + query;
  const id =
    i === 0
      ? live.profiles.find((p) => p.role.tag === "Mentor" && p.onboarded)
          ?.userId
      : live.competitions.find((c) => c.status.tag === "Open")?.id;
  return id === undefined ? page : page + query + id;
}
export function objective(i: number, search: string) {
  const q = new URLSearchParams(search),
    tab = q.get("tab") || "";
  if (i < 2 && q.has("item")) return 1;
  if (!tab) return 0;
  return objectives[i].findIndex(
    ([, suffix]) =>
      suffix === "?tab=" + tab ||
      (!suffix && tab === ["discover", "explore", "meetings", "professors"][i]),
  );
}
type Kind = MarkKind["tag"];

/** Whether the server has a mark, such as objective "0-1" or alert "message12". */
export const hasMark = (live: Pick<Live, "marks">, kind: Kind, key: string) =>
  live.marks.some((mark) => mark.kind.tag === kind && mark.key === key);

export const isDone = (live: Live, building: number, action: number) =>
  hasMark(live, "Objective", building + "-" + action);

/** How many of a building's objectives are finished. */
export const doneCount = (live: Live, building: number) =>
  objectives[building].filter((_, j) => isDone(live, building, j)).length;

/** Objectives being saved right now, so a redraw doesn't send one twice. */
const saving = new Set<string>();

/** Tick off an objective when `action` is one. */
export function useObjective(index: number, action: number) {
  const live = useLive();
  const add = useReducer(reducers.addMarks);
  useEffect(() => {
    const member = asMember(live);
    if (!member?.profile.onboarded || !live.marksReady || action < 0) return;
    const key = index + "-" + action;
    const job = member.me.id + ":" + key;
    if (isDone(live, index, action) || saving.has(job)) return;
    saving.add(job);
    add({ kind: { tag: "Objective" }, keys: [key] }).catch(
      // Not saved, so visiting again can still finish it.
      () => saving.delete(job),
    );
  }, [index, action, live, add]);
}
