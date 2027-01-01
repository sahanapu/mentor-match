# PRD: MentorshipMatch

> BPA 2026-27 V04 Virtual Web Application Team entry. Topic: "MentorshipMatch: Student-to-Professional Mentorship Platform."
> Source of truth for rules: 2026-2027 WSAP Guidelines v1.0, printed pp. 63-70. Submission due **Jan 15, 2027, 11:59 p.m. ET**.
> Built from `vision.json`. Assumptions the team has not confirmed are listed in §15.

## 1. Overview

### Product Summary
**MentorshipMatch** matches students with the right mentor and writes the request for them. High school and college students build a profile, get a ranked list of mentors with a reason for each match, send an AI-drafted request they edit themselves, book a video or chat session in the mentor's open time slots, and review the session afterward. Mentors cap their own capacity and can run competitions with internship prizes; companies post externships; students earn skill-track badges that mentors can see. Admins manage users, resolve flags and read live reports.

### Objective
Ship every BPA **required** feature first (P0), then the team's differentiators (P1, P2), all live by **Jan 12, 2027** so Jan 13-15 go to the combined PDF, forms and signatures. Judges first check "Team followed the topic": a NO on any required feature scores the entry zero (WSAP p.66, p.70).

### Market Differentiation
Cold email and LinkedIn give mentors no proof of skill and give students a blank page. The build must make proof visible (badges, competition placements, reviews on every student card) and make asking easy (ranked matches plus a drafted note in under 90 seconds). Mentor capacity limits must hold under heavy demand, because there are about ten students for every mentor.

### Magic Moment
A student adds a project and three interests, sees three ranked mentors with a one-line reason each, taps one, gets a drafted request note, edits a line, sends it, and the mentor sees it appear live. Requirements: recommendations render in under 300 ms from subscribed data; the draft returns in under 8 s; the request reaches the mentor's dashboard in under 1 s through a SpacetimeDB subscription with no refresh.

### Success Criteria
- Every row of the V04 technical rubric (/590) and presentation rubric (/155) is covered by at least one FR (matrix in §6).
- All P0 FRs deployed by Jan 4; all P1 by Jan 9; all P2 by Jan 12; feature freeze Jan 12.
- Time from sign-up to sent request under 90 s for a new student.
- Lighthouse (mobile) Performance ≥ 90, Accessibility ≥ 95, Best Practices ≥ 95 on Home, Mentors and Dashboard.
- Zero console errors on Chrome, Safari, Firefox and Edge (current versions) and on one iPhone and one Android phone.
- Every reducer and procedure has a doc comment; every AI use is logged in `docs/AI-LOG.md`.

## 2. Technical Architecture

### Architecture Overview
```mermaid
flowchart LR
  B[Browser: React + Vite SPA] -- WebSocket: reducers, views, subscriptions --> S[(SpacetimeDB Maincloud<br/>Rust module: tables, reducers,<br/>procedures, views)]
  B -- HTTPS POST /api/draft-request --> F[Vercel Function]
  F -- Messages API --> C[Claude API<br/>claude-opus-5-5]
  S -- procedure HTTP, 500 ms cap --> D[Daily.co REST API<br/>video rooms]
  S -- procedure HTTP, 500 ms cap --> R[Resend API<br/>email notifications]
  V[Vercel static hosting] --> B
```

### Chosen Stack
| Layer | Choice | Rationale |
|---|---|---|
| Frontend | React + Vite + TypeScript, Tailwind CSS | Team's most recent stack; static build on Vercel |
| Backend | SpacetimeDB Rust module (reducers + procedures) + 1 Vercel function | Reducers are the server-side logic; procedures call outside APIs; AI call needs more than 500 ms so it runs on Vercel |
| Database | SpacetimeDB (Maincloud) | Relational tables, SQL subscriptions, live updates |
| Auth | Custom email + password in the module (argon2), plus optional Google and Apple sign-in | Rubric scores hashing and role-based access; code stays the team's own. No auth service or library |
| Payments | None | Free product for a nonprofit client |

### Stack Integration Guide
Setup order:
1. **Module:** create a Rust module in `server/` with the SpacetimeDB CLI (installed: 2.14.1; `spacetime version upgrade` offers 2.19). Keep the `spacetimedb` crate on the same minor version as the CLI and Maincloud.
2. **Local server:** `spacetime start` in its own terminal; publish with `cd server && spacetime publish -y <db-name>` (publish has no `--project-path`; you must `cd`).
3. **Bindings:** `spacetime generate --lang typescript --out-dir client/src/module_bindings --module-path server` after every schema change. Commit the bindings.
4. **Client:** Vite React TS app in `client/` using the `spacetimedb` npm SDK. One connection module (`client/src/lib/conn.ts`) owns connect, reconnect with backoff, token storage and subscription setup.
5. **Vercel function:** `api/draft-request.ts` at repo root (Vercel picks up `/api`).
6. **Secrets for procedures:** `DAILY_API_KEY`, `RESEND_API_KEY`, `SITE_URL`, `ADMIN_EMAIL`, `GOOGLE_CLIENT_ID` and `APPLE_CLIENT_ID` are module environment settings (`Env` in `server/src/lib.rs`), read from the shell by `spacetime publish`. Never commit them. Works locally; Maincloud check pending (`docs/spikes.md`).

Environment variables:
| Variable | Where | Purpose |
|---|---|---|
| `VITE_STDB_HOST` | Vercel + `.env.local` | `wss://maincloud.spacetimedb.com` in production, `ws://127.0.0.1:3000` locally |
| `VITE_STDB_DB` | Vercel + `.env.local` | Database name |
| `ANTHROPIC_API_KEY` | Vercel only (server) | Claude API for drafts |
| `ALLOWED_ORIGIN` | Vercel only | Origin check for `/api/draft-request` |
| `VITE_GOOGLE_CLIENT_ID`, `VITE_APPLE_CLIENT_ID` | Vercel + `.env.local` | Optional. Show the Google and Apple buttons |

Gotchas (from the SDK source and past SpacetimeDB work):
- **Reducers cannot make network calls.** Procedures can (`#[spacetimedb::procedure]`, `ctx.http`), are stable in 2.x, and every outside request is capped at **500 ms**. Procedures are not automatically transactional: call the API first, then write the result in one short transaction; never hold a transaction open across a request.
- **Do not use HTTP handlers** (inbound routes); they are behind the `unstable` feature.
- **Row-level filters are unstable and not enforced.** Sensitive rows live in private tables and reach clients only through views that check `ctx.sender()`.
- `spacetime call` takes each argument as its own JSON value. SQL aggregates need an alias (`SELECT COUNT(*) AS n ...`).
- Removing or retyping a column on publish requires `--delete-data`. After the Jan 12 freeze, only additive schema changes.
- **Early spike (first task):** confirm Maincloud allows procedure HTTP and that the Daily and Resend calls finish under 500 ms. Fallback: call Daily/Resend from the Vercel function.

### Repository Structure
```
mentor-match/
├── server/                  # SpacetimeDB Rust module
│   ├── Cargo.toml
│   └── src/
│       ├── lib.rs           # module entry, shared types, init
│       ├── auth.rs          # register, login, logout, sessions, role guard
│       ├── profiles.rs      # profiles, interests, visibility, views
│       ├── matching.rs      # recommendation scoring view
│       ├── requests.rs      # mentor requests, drafts
│       ├── booking.rs       # slots, bookings, video-room procedure
│       ├── chat.rs          # messages
│       ├── reviews.rs
│       ├── competitions.rs
│       ├── externships.rs
│       ├── curriculum.rs    # tracks, modules, quizzes, badges
│       ├── admin.rs         # flags, audit log, reports, secrets
│       └── notify.rs        # email procedure
├── client/                  # React + Vite SPA
│   ├── src/
│   │   ├── module_bindings/ # generated, committed
│   │   ├── lib/             # conn.ts, auth.ts, validation.ts (zod schemas)
│   │   ├── components/ui/   # Button, Input, Card, Modal, Badge, Toast
│   │   ├── features/        # one folder per feature area
│   │   ├── pages/           # route components
│   │   └── styles/app.css   # Tailwind + design tokens
│   └── index.html
├── api/draft-request.ts     # Vercel function (Claude API)
├── docs/                    # prd.md, AI-LOG.md, WORKS-CITED.md, diagrams/
├── vision.json
└── vercel.json              # SPA rewrite to index.html
```

### Infrastructure & Deployment
- **Client + function:** Vercel (Git integration on `main`; preview deploys per branch). `vercel.json` rewrites non-`/api` paths to `/index.html`.
- **Module:** SpacetimeDB Maincloud. Publish from `server/`. Keep a separate dev database (`<db>-dev`) for testing so the judged database is never wiped.
- **Release rule:** publish the module before deploying a client that subscribes to new tables, or the subscription fails.

### Security Considerations
TLS everywhere (`wss://`, `https://`). Passwords hashed with argon2id in the module. Private tables for accounts, sessions, requests, messages, reviews, flags, secrets and quiz answers. Every reducer calls a role guard. All inputs validated twice (zod in the client, explicit checks in reducers). Admin actions written to `audit_log`. The AI endpoint checks Origin, caps input length and never receives email addresses. Details in §10.

### Cost Estimate (first 6 months, under 1,000 users)
| Service | Expected cost |
|---|---|
| Vercel Hobby | $0 |
| SpacetimeDB Maincloud | Free tier (confirm current limits before launch) |
| Claude API (`claude-opus-5-5`, low effort) | About $0.03 per draft (≈600 input + ≈1,500 output tokens at $4 / $20 per MTok); 500 drafts ≈ $15 |
| Daily.co | Free developer tier (confirm limits) |
| Resend | Free tier (confirm daily limit) |

## 3. Data Model

> **Changed Dec 25:** the full, current list of tables and fields is `docs/diagrams/database.md`, which matches the Rust code. The listing below is the original plan. Added since: `resume`, `professor`, `saved_person`, `forum_post`, `forum_reply`, `mentor_invite`, `password_reset`, `provider_login`, `provider_attempt`, `call_signal`, `draft_use` and `email_sent`. Added Dec 30 and 31: `resume_review` (a student asks a mentor to read their résumé) and `cancellation` (who called a session off). `profile` is now private and served by the `profiles` view to signed-in members.

All tables are private unless marked `public`. Syntax follows SpacetimeDB 2.x as used in the team's existing module (`#[spacetimedb::table(accessor = name, public)]`); confirm `#[auto_inc]`, `#[unique]` and `#[index(btree)]` names against the 2.x docs.

```rust
#[derive(SpacetimeType, Clone, Copy, PartialEq)] pub enum Role { Student, Mentor, Company, Admin }
#[derive(SpacetimeType, Clone, Copy, PartialEq)] pub enum Level { HighSchool, College, Professional }
#[derive(SpacetimeType, Clone, Copy, PartialEq)] pub enum Visibility { Public, Private }
#[derive(SpacetimeType, Clone, Copy, PartialEq)] pub enum AccountStatus { Active, Suspended }

#[spacetimedb::table(accessor = user_account)]          // private
pub struct UserAccount { #[primary_key] #[auto_inc] pub id: u64, #[unique] pub email: String,
  pub password_hash: String, pub role: Role, pub status: AccountStatus,
  pub failed_logins: u8, pub locked_until: Option<Timestamp>, pub created_at: Timestamp }

#[spacetimedb::table(accessor = login_session)]         // identity -> account
pub struct LoginSession { #[primary_key] pub identity: Identity, #[index(btree)] pub user_id: u64,
  pub created_at: Timestamp, pub last_seen: Timestamp }

#[spacetimedb::table(accessor = profile, public)]       // safe-to-show fields only
pub struct Profile { #[primary_key] pub user_id: u64, pub display_name: String, pub headline: String,
  pub level: Level, pub field: String, pub org: String, pub role: Role, pub avg_rating_x10: u16 }

#[spacetimedb::table(accessor = profile_detail)]        // served by view visible_profile_details
pub struct ProfileDetail { #[primary_key] pub user_id: u64, pub bio: String, pub career_goals: String,
  pub bio_visibility: Visibility, pub goals_visibility: Visibility }

#[spacetimedb::table(accessor = interest, public)]
pub struct Interest { #[primary_key] #[auto_inc] pub id: u64, #[unique] pub name: String }
#[spacetimedb::table(accessor = profile_interest, public)]
pub struct ProfileInterest { #[primary_key] #[auto_inc] pub id: u64, #[index(btree)] pub user_id: u64, #[index(btree)] pub interest_id: u64 }

#[spacetimedb::table(accessor = mentor_settings, public)]
pub struct MentorSettings { #[primary_key] pub user_id: u64, pub accepting: bool, pub max_open_requests: u8 }
#[spacetimedb::table(accessor = availability_slot, public)]
pub struct AvailabilitySlot { #[primary_key] #[auto_inc] pub id: u64, #[index(btree)] pub mentor_id: u64,
  pub starts_at: Timestamp, pub ends_at: Timestamp, pub booked: bool }
```
Remaining tables (same conventions; `id: u64` auto-increment primary key, `created_at: Timestamp`):

| Table | Visibility | Fields |
|---|---|---|
| `mentor_request` | private | student_id (idx), mentor_id (idx), project_summary, note, status {Pending, Accepted, Declined, Withdrawn}, responded_at? |
| `outreach_draft` | private | student_id (idx), mentor_id, project_summary, draft_text, sent: bool |
| `booking` | private | request_id (idx), slot_id (idx, not unique: a cancelled booking's slot can be booked again), student_id, mentor_id, mode {Video, Chat}, video_url?, status {Scheduled, Completed, Cancelled} |
| `message` | private | request_id (idx), sender_id, body (≤ 2,000 chars), sent_at |
| `review` | private | booking_id + reviewer_id (unique pair, enforced in reducer), reviewee_id (idx), rating 1-5, comment, visibility |
| `flag` | private | reporter_id, target_kind {User, Message, Review, Submission, Competition, Externship}, target_id, reason, status {Open, Resolved, Dismissed}, resolved_by? |
| `audit_log` | private | admin_id, action, target_kind, target_id, detail, at |
| `competition` | public | host_id (idx), title, prompt, field, prize_kind {Internship, LabSpot, Other}, prize_text, deadline, status {Open, Judging, Closed} |
| `submission` | private | competition_id (idx), student_id (idx), link, summary, score?, placement? |
| `externship` | public | company_id (idx), title, description, field, weeks, remote, deadline, status {Open, Closed} |
| `application` | private | externship_id (idx), student_id (idx), statement, status {Submitted, Accepted, Declined} |
| `track` / `track_module` | public | track: title, field, description; module: track_id (idx), position, title, content_md |
| `quiz_question` | private | module_id (idx), prompt, choices: Vec<String>, correct_index (never sent to clients) |
| `quiz_attempt` | private | module_id, student_id, score, passed |
| `badge` | public | user_id (idx), kind {TrackComplete, CompetitionPlacement}, ref_id, label, awarded_at |
| `email_job` | private | scheduled_id, scheduled_at, kind {RequestSent, RequestAccepted, BookingMade}, ref_id; a queue that runs `notify_email` |

### Relationships
- `user_account` 1:1 `profile`, `profile_detail`, `mentor_settings` (by `user_id`). Suspending keeps every row. Deleting an account removes its rows and everything that depends on them; only the audit log stays.
- `profile` M:N `interest` through `profile_interest` (no repeated interest strings).
- `mentor_request` N:1 student and N:1 mentor; 1:N `message`; 1:N `booking`.
- `booking` N:1 `availability_slot` (one active booking per slot, enforced in the reducer); 1:N `review` (one per side).
- `competition` 1:N `submission`; `externship` 1:N `application`; `track` 1:N `track_module` 1:N `quiz_question`.
- `badge` N:1 user; `ref_id` points to a track or competition.

### Indexes
`login_session.user_id` (find a user's sessions), `profile_interest.user_id` and `.interest_id` (matching joins), `availability_slot.mentor_id`, `mentor_request.student_id` and `.mentor_id` (dashboards), `message.request_id` (thread load), `review.reviewee_id` (rating rollup), `submission.competition_id`, `application.externship_id`, `badge.user_id`, `user_account.email` unique (login lookup).

## 4. API Specification

### API Design Philosophy
RPC over the SpacetimeDB WebSocket. **Reducers** are transactional writes (all or nothing) and return `Result<(), String>`; the error string is shown to the user. **Procedures** call outside APIs. **Views** return only the rows the caller may see. Every reducer starts with `let me = require_role(ctx, &[...])?;`, which maps `ctx.sender()` to an active account through `login_session`. Lists are small enough for full subscriptions; competition submissions and messages paginate client-side at 50.

### Endpoints
| Name | Kind | Args | Allowed | Behavior / errors |
|---|---|---|---|---|
| `register` | reducer | email, password, role (Student/Mentor/Company), display_name, level | anyone | Validates email format, password ≥ 10 chars with a letter and digit; argon2id hash; creates account, profile, session. Errors: "Email already registered" |
| `login` | procedure | email, password | anyone | Verifies hash; 5 failures lock 15 min; binds `ctx.sender()` to account. Generic error "Email or password is wrong" |
| `logout` | reducer | - | signed in | Deletes this identity's session |
| `change_password` | reducer | old, new | signed in | Re-verifies old password |
| `logout_others` | reducer | none | signed in | Ends every other session of this account |
| `request_password_reset` | reducer | email | anyone | Emails a link that works once, for one hour, at most every 5 min. Same answer whether or not the email has an account |
| `reset_password` | reducer | code, new password | the link's code | Checks the hashed code, logs out other browsers, signs in |
| `admin_save_reset_code` | reducer | user_id, secret | Admin | Saves the hash of a code the admin's browser made, for a reset link to pass on when email isn't set up. Written to the audit log |
| `delete_my_account` | reducer | password | signed in, not admins | Deletes the account and everything that depends on it. People with a session coming up with them get an email |
| `update_profile` | reducer | headline, field, org, bio, career_goals, bio_visibility, goals_visibility | owner | Length limits: headline 80, bio 1,000, goals 500 |
| `set_tags` | reducer | kind (Interest/Skill), names: Vec<String> | owner | Up to 8 of each kind, each 2-40 chars; capitals are ignored when comparing; creates missing `interest` rows |
| `finish_onboarding` | reducer | - | owner | Refuses until the profile is complete enough. Mentors stay hidden from students until then |
| `begin_provider_sign_in` / `finish_provider_sign_in` | reducer | nonce / display_name | anyone / the provider's token | Google and Apple sign-in. Checks the token's issuer, audience and one-time code |
| `use_draft` | reducer | - | Student | Called by the Vercel function. 10 AI drafts in 24 hours |
| `send_signal` | reducer | booking_id, kind, payload | booking party | Short messages two browsers use to start a direct video call |
| `create_post` / `create_reply` | reducer | fields | signed in | Group forum discussions |
| `submit_outreach_review` / `withdraw_outreach_review` | reducer | draft fields / draft_id | Student (own) | Sends a letter to the admins for review, or takes it back. Needs a finished profile |
| `reject_outreach` | reducer | draft_id, reason | Admin | Returns the letter with a reason. Written to the audit log |
| `approve_outreach` | procedure | draft_id | Admin | POST Resend with `reply_to` set to the student's address, then marks it sent. A send that never finished can be handled again after 10 min. Written to the audit log |
| `delete_draft` | reducer | draft_id | Student (own) | Any letter except one still waiting for review |
| `set_mentor_settings` | reducer | accepting, max_open_requests (1-20) | Mentor | |
| `add_slots` / `remove_slot` | reducer | 1 to 12 times / id | Mentor (own) | 15-120 min, within the next year, no overlap; all of them are saved or none; cannot remove booked |
| `save_draft` | reducer | mentor_id, project_summary, draft_text | Student | Stores the edited AI draft |
| `send_request` | reducer | mentor_id, project_summary, note | Student | Mentor must be accepting and under `max_open_requests`; one pending request per pair |
| `respond_request` | reducer | request_id, accept | Mentor (own) | Pending only |
| `withdraw_request` | reducer | request_id | Student (own) | Pending only |
| `end_mentorship` | reducer | request_id | request parties | Accepted only. Closes the chat, cancels sessions that haven't started; the student may ask again |
| `book_session` | reducer | request_id, slot_id, mode | Student (own, Accepted) | Marks slot booked in the same transaction; then client calls `create_video_room` for Video |
| `create_video_room` | procedure | booking_id, secret | booking party | POST Daily.co `/v1/rooms` (500 ms cap), then writes `video_url` |
| `cancel_booking` / `complete_booking` | reducer | booking_id | booking party | Cancel frees the slot, and only works before the session starts; complete only after it starts |
| `respond_proposal` | reducer | booking_id, accept | the one who was asked | Accepting makes it a session and queues reminders for an hour before. Turning it down frees the slot and tells the other person |
| `ask_resume_review` | reducer | mentor_id, question | Student | Needs a saved résumé. The mentor must be taking requests or already matched. One waiting per mentor, 5 in total |
| `answer_resume_review` / `decline_resume_review` | reducer | review_id, feedback / review_id | Mentor (own) | Feedback 20-4,000 chars. Both erase the mentor's copy of the résumé |
| `withdraw_resume_review` | reducer | review_id | Student (own) | Waiting only. Deletes the row |
| `send_message` | reducer | request_id, body | request parties | Accepted requests only; 1-2,000 chars |
| `leave_review` | reducer | booking_id, rating, comment, visibility | booking party | Completed bookings only, after a message in the chat unless that chat is closed; one per side; updates `profile.avg_rating_x10` |
| `flag_content` | reducer | target_kind, target_id, reason | signed in | Reason 5-500 chars; one open flag per reporter and target |
| `notify_email` | procedure | kind, ref_id | internal (runs from the `email_job` queue; clients cannot call it) | POST Resend; failure is logged, never blocks the action |
| `create_competition` / `close_competition` | reducer | fields / id | Mentor, Company | Close awards placement badges (top 3) |
| `submit_entry` / `score_submission` | reducer | competition_id, link, summary / submission_id, score, placement | Student / host | One entry per student; link must be https |
| `post_externship` / `apply_externship` / `decide_application` | reducer | fields | Company / Student / Company | Statement 50-1,500 chars |
| `submit_quiz` | reducer | module_id, answers: Vec<u8> | Student | Server scores; ≥ 80% passes; last module passed awards track badge |
| `admin_*` | reducer | `add_user`, `delete_user`, `set_user_status`, `set_role`, `edit_profile`, `delete_content`, `resolve_flag`, `create_track`/`module`/`question`, `edit_track`/`module`, `import_mentors`/`professors` | Admin | Every call writes `audit_log`; client confirms destructive actions. Suspending someone or changing their role ends their mentorships, sessions and open listings. Deleting content closes the reports about it |
| `my_account`, `my_requests`, `my_bookings`, `my_messages`, `my_drafts`, `visible_reviews`, `visible_profile_details`, `my_submissions`, `host_submissions`, `my_applications`, `company_applications`, `quiz_prompts`, `my_quiz_attempts`, `mentor_recommendations` | views | - | caller-scoped | Filter by `ctx.sender()` |
| `admin_users`, `admin_flags`, `admin_audit`, `admin_reports` | views | - | Admin | Reports: signups per week by role, requests sent/accepted, sessions completed, average rating, open flags |

**`mentor_recommendations` scoring** (explainable for judges, code in `server/src/matching.rs`): four scores from 0 to 100, each "what share of their words are also in yours". The total averages only the scores with information on both sides, so leaving out a résumé or a career goal doesn't lower it.

| Score | The mentor's words | The student's words |
|---|---|---|
| Résumé | skills | résumé |
| Expertise | field and skills | field, skills and interests |
| Topic | mentoring topics (their field if they have none) | interests and project |
| Career | job title | career goals |

Professors list whole research areas, so theirs weighs the closest area with how many areas fit. A `reasons` list names what the two have in common, strongest first, and is empty when nothing matches. Mentors who aren't accepting or are full are marked, not hidden.

**Vercel function `POST /api/draft-request`**
```
Body: { mentorName: string, mentorField: string, mentorInterests: string[], studentInterests: string[], projectSummary: string (20-800 chars), goal: string (≤ 300) }
Response 200: { draft: string }   // 90-150 words, plain text
Header: Authorization: Bearer <the student's SpacetimeDB token>
Response 400: { error: "Invalid input" }   401: not logged in   403: { error: "Forbidden origin" }
Response 429: today's drafts are used up   502: { error: "Draft unavailable, write your own note" }
```
Implementation: `import Anthropic from "@anthropic-ai/sdk"`, `const client = new Anthropic()` (reads `ANTHROPIC_API_KEY`), `client.beta.messages.create({ model: "claude-opus-5-5", max_tokens: 4000, output_config: { effort: "low" }, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default", system, messages })`. Read text blocks only; treat `stop_reason === "refusal"` as 502. Catch `Anthropic.RateLimitError` then `Anthropic.APIError`. No email addresses or full names beyond the mentor's display name are sent.

## 5. User Stories

### Epic: Accounts and Profiles
**US-001** As Priya (student), I want to sign up with email and password so that my matches and requests are saved. AC: valid form creates an account and lands on onboarding; a used email shows "Email already registered"; a weak password shows the rule inline before submit.
**US-002** As Priya, I want to choose interests and goals and hide my goals from the public so that matches fit and I control what people see. AC: private goals are invisible to other students and visible to mentors I have requested.
**US-003** As a mentor, I want to set my capacity and time slots so that I am never buried in requests. AC: at capacity, my card shows "Not taking requests" and `send_request` fails with that message.

### Epic: Matching and Requests
**US-004** As Priya, I want ranked mentors with reasons so that I know whom to ask. AC: top 10 render under 300 ms; each card shows a reason; search by name, field or interest filters live.
**US-005** As Priya, I want a drafted request note from my project so that I ask well. AC: draft arrives in under 8 s; I can edit before sending; on failure I see "Draft unavailable, write your own note" and an empty editor.
**US-006** As a mentor, I want to accept or decline requests live so that students hear back fast. AC: new requests appear without refresh; the student is emailed on accept.

### Epic: Sessions, Chat, Reviews
**US-007** As Priya, I want to book a mentor's open slot as video or chat so that we can meet. AC: a booked slot disappears for others instantly; video bookings get a room link.
**US-008** As either party, I want to chat in real time so that we can plan. AC: messages appear for both in under 1 s.
**US-009** As either party, I want to leave a review after a session so that others can trust the platform. AC: only after a completed session; one per side; public or private.

### Epic: Proof of Skill
**US-010** As a mentor, I want to run a competition with an internship prize so that skilled students find me. AC: I see all submissions privately, score them, and closing awards badges.
**US-011** As a company, I want to post an externship and review applications. AC: applicants see their status update live.
**US-012** As Priya, I want to finish a skill track and earn a badge so that mentors see proof. AC: passing every module quiz at 80% or more awards a badge on my profile.

### Epic: Safety and Administration
**US-013** As any user, I want to flag a profile, message, review or listing so that admins can act. AC: flag goes to the admin queue instantly.
**US-014** As an admin, I want to suspend users, edit or delete content, resolve flags and see reports, with every action logged. AC: suspended users cannot sign in; destructive actions ask for confirmation; reports match live data.

## 6. Functional Requirements

| ID | Title | Pri | Acceptance criteria | Stories |
|---|---|---|---|---|
| FR-001 | Registration | P0 | Fields validated in client (zod) and reducer; argon2id hash; role chosen; lands on onboarding | US-001 |
| FR-002 | Login, logout, lockout | P0 | Generic error; 5 failures lock 15 min; logout ends the identity's session | US-001 |
| FR-003 | Session persistence | P0 | Survives reload and new tab (token in localStorage); falls back to sessionStorage, then memory, when storage is blocked | US-001 |
| FR-004 | Profiles | P0 | Mentor and student profiles with interests (normalized), career goals, field, level, org | US-002 |
| FR-005 | Content visibility | P0 | Bio, goals and reviews can be public or private; views enforce it | US-002, US-009 |
| FR-006 | Mentor capacity and slots | P0 | Capacity 1-20; slot rules per §4 | US-003 |
| FR-007 | Browse and search mentors | P0 | Live filter by name, field, interest, level, accepting; empty and no-results states | US-004 |
| FR-008 | Send, accept, decline, withdraw requests | P0 | Rules per §4; live status on both dashboards | US-006 |
| FR-009 | Session booking | P0 | Video or chat; slot locks in the same transaction | US-007 |
| FR-010 | Live chat | P0 | Accepted pairs only; under 1 s delivery | US-008 |
| FR-011 | Reviews | P0 | After completed sessions; rating rollup on profile | US-009 |
| FR-012 | Flagging | P0 | Flag any user content; one open flag per reporter and target | US-013 |
| FR-013 | Admin panel | P0 | Password-protected, Admin role only; add, edit, delete users and content; resolve flags; confirmation on destructive actions | US-014 |
| FR-014 | Audit log | P0 | Every admin action recorded and viewable | US-014 |
| FR-015 | Admin reports | P0 | Interactive charts (our own SVG) from live data; numbers match SQL counts | US-014 |
| FR-016 | Required site credits | P0 | Footer on every page: chapter, team names, theme, school, city, state, year | - |
| FR-017 | Recommendations | P1 | Scoring per §4 with reasons | US-004 |
| FR-018 | AI-drafted request | P1 | Per §4 function; draft saved and editable; fallback path | US-005 |
| FR-019 | Video rooms | P1 | Procedure creates Daily room; fallback: Jitsi link if the call fails | US-007 |
| FR-020 | Email notifications | P1 | On request sent, accepted, meeting asked for, booking made, meeting called off, résumé review asked for and answered, and an hour before a session; never blocks the action. At most one of each kind an hour from the same person to the same person, and 20 a day per sender. No text that a member wrote, except names | US-006 |
| FR-021 | Competitions | P1 | Create, submit, score, close with placement badges | US-010 |
| FR-022 | Externships | P2 | Post, apply, decide; live status | US-011 |
| FR-023 | Skill tracks and badges | P2 | Server-scored quizzes; answers never sent to clients | US-012 |
| FR-024 | About and help pages | P1 | How it works, safety rules, contact, Works Cited page | - |
| FR-025 | Résumé reviews | P2 | A student sends a résumé and a question to one mentor, who writes feedback or declines; nobody else can read either | - |

**BPA rubric coverage**
| Rubric row (WSAP pp. 66-70) | FRs |
|---|---|
| Layout, aesthetic, contrast, writing | §9 design system, FR-024 |
| Performance optimization | §7 performance |
| Navigational links, form feedback, cross-browser | §8, FR-001, FR-007, §7 |
| Search feature | FR-007 |
| Database use, conceptual model, redundancy, unique keys | §3 (normalized interests, unique keys), `docs/diagrams/` |
| Data encryption, sensitive data encryption | FR-001 (argon2id), TLS, private tables |
| Database access control, security functionality | FR-002, FR-013, §10 role guard |
| System diagram | §2 mermaid + `docs/diagrams/system.md`, updated with schema |
| Session state management | FR-003 |
| Form validation (client and server) | FR-001, §4 limits |
| Queries / procedures | Reducers, procedures, views (§4) |
| Error handling | §12 |
| Web-based reports, report accuracy | FR-015 |
| Admin data control, admin functions | FR-013, FR-014 |
| Code documentation | Success criteria (doc comment on every reducer) |
| Content visibility control | FR-005 |
| Core user features | FR-001 to FR-004, FR-008 |
| Presentation: process, demo, logical design, code structures, Q&A | Each member presents the parts they wrote |

## 7. Non-Functional Requirements

### Performance
LCP < 2.0 s and INP < 200 ms on a mid-range phone (Lighthouse mobile); initial JS < 200 KB gzipped (route-level code splitting); images WebP/AVIF, sized with `srcset`, lazy below the fold; fonts self-hosted with `font-display: swap`; reducer round trip < 150 ms p95.

### Security
argon2id (m = 19,456 KiB, t = 2, p = 1; lower memory only if the spike shows reducer limits); lockout after 5 failures; no secrets in the repo (secret scanning on push); private tables for all sensitive data; HTML never rendered from user input (React escaping, no `dangerouslySetInnerHTML`); links in submissions must be `https://` and open with `rel="noopener noreferrer"`.

### Accessibility
WCAG 2.1 AA: text contrast ≥ 4.5:1 (palette verified in §9), visible focus ring on every control, full keyboard use, labels on every input, `aria-live` region for toasts and new messages, reduced-motion respected.

### Scalability
1,000 registered users and 100 concurrent connections on Maincloud's free tier; subscriptions scoped to the caller's rows.

### Reliability
Site and database available Jan 15, 2027 through judging. Outside API failures degrade gracefully (draft, video, email each have a fallback). Dev database separate from the judged one.

## 8. UI/UX Requirements

Every data screen has four states: **Loading** (skeleton cards matching the final layout), **Empty** (plain sentence plus one next-step button), **Populated**, **Error** (what happened plus a retry button). Toasts confirm every action.

| Screen | Route | Purpose and key interactions |
|---|---|---|
| Home | `/` | Value prop, magic-moment demo, "Find a mentor" and "Become a mentor" buttons, credits footer |
| Sign up / Log in | `/signup`, `/login` | Role picker, inline validation, lockout message |
| Onboarding | `/onboarding` | 3 steps: interests, goals and visibility, project (students) or capacity and slots (mentors) |
| Mentors | `/mentors` | Ranked list with reasons, search box, filters; card opens profile |
| Profile | `/u/:id` | Public fields, badges, reviews, "Request" button, flag menu |
| Request composer | `/request/:mentorId` | Project summary, "Draft my note" button, editable draft, send |
| Dashboard | `/dashboard` | Student: requests, bookings, badges. Mentor: incoming requests live, slots, capacity toggle |
| Booking | `/book/:requestId` | Slot picker (week view), mode toggle, confirmation |
| Chat | `/chat/:requestId` | Live thread, composer, flag message |
| Session review | `/review/:bookingId` | Stars, comment, visibility toggle |
| Competitions | `/competitions`, `/competitions/:id` | List, detail, submit; host view with scoring and close |
| Externships | `/externships`, `/externships/:id` | List, apply; company view with applicants |
| Tracks | `/tracks`, `/tracks/:id` | Modules, quiz, badge earned screen |
| Settings | `/settings` | Profile edit, visibility, password, log out |
| Admin | `/admin/*` | Users, Flags (queue), Content, Reports (charts), Audit log, Tracks editor |
| About | `/about`, `/works-cited` | How it works, safety, team, sources |

> **Changed Dec 25:** the screens above now live inside the campus and its four centers. A profile is `/centers/mentorship?person=ID`, a mentorship with its chat and sessions is `/centers/mentorship?with=ID`, a session with its confirmation and notes is `/centers/conferences?item=ID`, and a password reset link opens `/reset`.

## 9. Design System

### Color Tokens (contrast verified 2026-12-20)
```css
:root {
  --color-primary: #2344C4;        /* 7.79:1 on white */
  --color-primary-hover: #1A3399;  /* 10.62:1 */
  --color-accent: #C2410C;         /* 5.18:1, highlights and badges */
  --color-background: #FFFFFF;
  --color-surface: #F5F7FB;
  --color-text: #14172B;           /* 17.69:1 */
  --color-text-muted: #4A5068;     /* 7.96:1 */
  --color-border: #D9DEEA;         /* decorative dividers only */
  --color-border-strong: #767E96;  /* inputs, 4.04:1 (needs 3:1) */
  --color-success: #1F7A4D;        /* 5.32:1 */
  --color-warning: #8A5300;        /* 6.33:1 */
  --color-error: #B42318;          /* 6.57:1 */
}
```

### Typography Tokens
Headings **Fraunces** (variable), body **Inter** (variable), both self-hosted with `@fontsource-variable/fraunces` and `@fontsource-variable/inter` (SIL OFL; cite in Works Cited).
`--text-xs .75rem; --text-sm .875rem; --text-base 1rem; --text-lg 1.125rem; --text-xl 1.25rem; --text-2xl 1.5rem; --text-3xl 1.875rem; --text-4xl 2.25rem`. Body line-height 1.6, headings 1.2. Minimum body size 16px.

### Spacing Tokens
4px base: `--space-1 .25rem` through `--space-12 3rem`; 24px between cards, 48px between page sections, max content width 1120px.

### Component Specifications
Button: primary (filled), secondary (outline), ghost; sizes sm 36px / md 44px tall; radius 10px; focus ring 3px `--color-primary` at 40% opacity with 2px offset. Input: 44px tall, 1px `--color-border-strong`, radius 8px, error text below in `--color-error`. Card: `--color-surface`, radius 14px, 20px padding, shadow `0 1px 2px rgb(20 23 43 / .06)`. Modal: 480px max width, focus trapped, Esc closes. Badge: pill, 12px text, accent or success fill with white text only where contrast ≥ 4.5:1.

### Tailwind Configuration (Tailwind v4, CSS-first)
```css
@import "tailwindcss";
@theme {
  --color-primary: #2344C4; --color-primary-hover: #1A3399; --color-accent: #C2410C;
  --color-surface: #F5F7FB; --color-ink: #14172B; --color-muted: #4A5068;
  --color-line: #D9DEEA; --color-line-strong: #767E96;
  --color-success: #1F7A4D; --color-warning: #8A5300; --color-error: #B42318;
  --font-heading: "Fraunces Variable", serif; --font-body: "Inter Variable", sans-serif;
  --radius-card: 14px; --radius-control: 10px;
}
```

## 10. Auth Implementation

### Auth Flow
1. Client connects anonymously; SpacetimeDB issues an identity and token.
2. `register` or `login` binds that identity to an account in `login_session`.
3. Token saved (FR-003). On reconnect the same identity returns, `my_account` view resolves, user stays signed in.
4. `logout` deletes the session row and clears the stored token; a fresh anonymous identity is created.

### Provider Configuration
`server/Cargo.toml`: `spacetimedb`, `argon2` (with `password-hash`). **Spike task:** confirm `argon2` compiles for the module target and that `ctx.rng()` can generate the salt (encode 16 random bytes with `SaltString::encode_b64` if the RNG traits do not match); time a hash inside a reducer.

### Protected Routes
Client `RequireRole` wrapper reads `my_account`; unauthenticated users go to `/login?next=...`; wrong role shows a 403 page. The server is the real gate: every reducer and view checks the role again.

### User Session Management
Sessions last until logout. `last_seen` updates on connect. Admin suspension deletes all of a user's sessions immediately.

### Role-Based Access
`fn require_role(ctx: &ReducerContext, allowed: &[Role]) -> Result<UserAccount, String>` looks up `login_session` by `ctx.sender()`, loads the active account and checks the role. The account that registers with the `ADMIN_EMAIL` setting becomes the first admin; later admins are promoted by `admin_set_role`.

## 11. Payment Integration
None. The client is a nonprofit and the product is free.

## 12. Edge Cases & Error Handling
- Double booking: two students click the same slot; the reducer transaction lets one win and the other sees "That time was just taken."
- Mentor reaches capacity while a student composes: `send_request` fails with "This mentor just filled up. Here are similar mentors."
- Draft API slow or down: writing and sending never wait for it. A draft that comes back after the student started typing is offered beside their note, and never replaces it. After 30 s, the message per §4. (Changed Dec 31: this used to be an 8 s limit.)
- Daily or Resend failure or 500 ms timeout: booking still succeeds; Jitsi fallback link; email failure logged in `audit_log` as system.
- Suspended user mid-session: sessions deleted, client shows "Your account is suspended" on next action.
- Lost connection: a line on every page says "You're offline. Reconnecting…", and it reconnects by itself. Pressing a button says that nothing was sent, and the form keeps its text.
- Review spam: one per booking side; flagged reviews hidden from public once an admin removes them.
- Competition deadline passes during upload: reducer checks `ctx.timestamp` against deadline.
- Invalid or very long input anywhere: reducer rejects with a field-specific message; nothing partial is written.

## 13. Dependencies & Integrations
**Server:** `spacetimedb`, `argon2`, `serde_json` (API bodies), `log`.
**Client:** `react`, `react-dom`, `react-router`, `spacetimedb` (TS SDK), `react-hook-form`, `zod`, `@hookform/resolvers`, `recharts`, `lucide-react`, `tailwindcss`, `@tailwindcss/vite`, `@fontsource-variable/inter`, `@fontsource-variable/fraunces`, `vitest`, `@testing-library/react`.
**Function:** `@anthropic-ai/sdk`.
**Services:** SpacetimeDB Maincloud, Vercel, Claude API, Daily.co, Resend.
BPA rule: helper libraries are allowed and must be cited in `docs/WORKS-CITED.md`; no downloaded code for a major component (no admin templates, auth services, booking widgets or chat kits).

## 14. Out of Scope
Payments; native mobile apps; scraping professor directories (use mentors who sign up); sending email from a student's own Gmail (the student sends outreach themselves); in-house video calling (Daily rooms instead); parental-consent workflow and age verification (noted for after BPA); multiple languages.

## 15. Open Questions
1. Module language: Rust assumed (SDK already on the machine, Same Moon experience). Confirm, or switch before any code.
2. Frontend: React + Vite assumed. Confirm.
3. Footer credits (FR-016): chapter name, school, city, state.
4. Has the advisor confirmed V04 registration (closed Dec 1, 2026)?
5. Owners decided Dec 20 (see roadmap): Sriyan writes the server side, Mustafa owns design and UI, sahanapu has lighter work (docs, content, one page, testing). Each member writes and explains their own parts.
6. Daily.co or Jitsi-only for video, and is Maincloud procedure HTTP allowed (spike)?
7. Colors and fonts in §9 are proposals; keep or change?
8. Youth safety policy for minors meeting adults (session rules, admin escalation) for the About page.
