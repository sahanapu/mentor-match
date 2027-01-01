import { loadToken } from "./tokenStore";

/** The button only shows where the site has a drafting key. See .env.example. */
export const canDraftNotes = import.meta.env.VITE_REQUEST_DRAFTS === "on";

/** Ask our Vercel function (api/draft-request.ts) for a first draft of a request note. */
export type DraftInput = {
  mentorName: string;
  mentorField: string;
  mentorInterests: string[];
  studentInterests: string[];
  projectSummary: string;
  goal: string;
};

export async function draftRequest(input: DraftInput): Promise<string> {
  const failed = new Error("Draft unavailable, write your own note.");
  const response = await fetch("/api/draft-request", {
    method: "POST",
    // The function uses this to count drafts, so only signed-in students can ask for one.
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${loadToken()}`,
    },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(30_000),
  }).catch(() => {
    throw failed;
  });
  const answer = await response.json().catch(() => ({}));
  if (response.status === 429 && answer.error) throw new Error(answer.error);
  if (!response.ok || typeof answer.draft !== "string") throw failed;
  return answer.draft;
}
