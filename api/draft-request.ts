/**
 * POST /api/draft-request: drafts a mentorship request note for the student to edit.
 *
 * It runs on Vercel because an AI reply takes longer than SpacetimeDB's 500 ms limit, and
 * because the API key must never reach the browser. TASK-026 replaces SAMPLE_DRAFT.
 */
import { z } from 'zod';

const Body = z.object({
  mentorName: z.string().trim().min(1).max(80),
  mentorField: z.string().trim().max(80),
  mentorInterests: z.array(z.string().trim().max(40)).max(8),
  studentInterests: z.array(z.string().trim().max(40)).max(8),
  projectSummary: z.string().trim().min(20).max(800),
  goal: z.string().trim().max(300),
});

const SAMPLE_DRAFT = 'Sample draft. The real one is written in TASK-026.';

/** Our own site, plus this deployment's own URLs so previews work. */
function isAllowedOrigin(origin: string | null): boolean {
  const { ALLOWED_ORIGIN, VERCEL_URL, VERCEL_BRANCH_URL } = process.env;
  const allowed = [
    ALLOWED_ORIGIN,
    VERCEL_URL && `https://${VERCEL_URL}`,
    VERCEL_BRANCH_URL && `https://${VERCEL_BRANCH_URL}`,
  ];
  return Boolean(origin) && allowed.includes(origin!);
}

export async function POST(request: Request): Promise<Response> {
  if (!isAllowedOrigin(request.headers.get('origin'))) {
    return Response.json({ error: 'Forbidden origin' }, { status: 403 });
  }
  const body = Body.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return Response.json({ error: 'Invalid input' }, { status: 400 });
  }
  return Response.json({ draft: SAMPLE_DRAFT });
}
