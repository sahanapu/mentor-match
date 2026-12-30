# AI Usage Log

BPA V04 is AI Policy Level 2: Permitted with Citation. Every use of a generative AI tool goes here. This log becomes the AI Usage & Documentation Form (every team member signs a copy) and the MLA citations in `WORKS-CITED.md`.

Citation format: "Prompt description" prompt. Tool, Version, Developer, Date, URL.

| Date | Tool and model | Developer | What was asked | What was used | Reviewed by |
|---|---|---|---|---|---|
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Find the official 2026-27 BPA V04 guidelines, rubric and AI policy; summarize the rules | Rule summary and page citations used to plan; all facts checked against the official PDFs | _team member_ |
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Check whether SpacetimeDB server code can call outside APIs | Finding (procedures allowed, 500 ms limit) verified in the SpacetimeDB 2.11 source | _team member_ |
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Turn the team's brainstorm and the V04 topic into a product vision and PRD (`vision.json`, `docs/prd.md`) | Planning documents; team reviews and edits before building | _team member_ |
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Break the PRD into a dated build roadmap with proposed owners (`docs/product-roadmap.md`) | Planning document; team confirms owners and dates | _team member_ |
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Reassign roadmap owners and write Mustafa's design and UI task list (`docs/team/mustafa.md`) | Planning document; Mustafa reviews | _team member_ |
| 2026-12-20 | Claude Code (Claude Opus 5.5) | Anthropic | Download the repo, summarize my assigned tasks, explain the BPA AI policy | Task summary and policy explanation, used for planning; checked against CONSTITUTION.md | sahanapu |
| 2026-12-22 | Claude Code (Claude Opus 5.5) | Anthropic | Draft the system diagram and database ER diagram from PRD §2 and §3 (`docs/diagrams/`) | Draft diagrams and notes; sahanapu reviews, edits and must be able to explain every box and line | _team member_ |
| 2026-12-22 | Claude Code (Claude Opus 5.5) | Anthropic | Set up git and GitHub sign-in on my Mac; list the roadmap tasks | Setup steps and task summary; no project code | sahanapu |
| 2026-12-22 | Claude Code (Claude Opus 5.5) | Anthropic | Draft the system diagram and database ER diagram from PRD §2 and §3 (`docs/diagrams/`) | Draft diagrams and notes; sahanapu reviews, edits and must be able to explain every box and line | _team member_ |
| 2026-12-22 | Claude Code (Claude Opus 5.5) | Anthropic | Set up git and GitHub sign-in on my Mac; list the roadmap tasks | Setup steps and task summary; no project code | sahanapu |
| 2026-12-22 | Claude Code (Claude Opus 5.6) | Anthropic | Scaffold the project: server tables and stubs, client connection, draft function stub, deploy config; run the Phase 0 spikes | Table definitions from the PRD, stubs with no feature logic, connection and token storage code with tests, input and origin checks in `api/draft-request.ts`, setup docs, spike results in `docs/spikes.md` | _team member_ |

| 2026-12-22 | Codex (GPT-6) | OpenAI | Run the scaffold locally and build a minimal black-and-white preview of the platform screens | React screen scaffolds, CSS, sample data, local development setup and build verification; final feature logic and design require team review | _pending Mustafa review_ |
| 2026-12-25 | Claude Code (Claude Opus 5.6) | Anthropic | Build the logic behind Mustafa's screens: accounts, Google and Apple sign-in, onboarding for each role, matching, requests, booking, video calls, chat, competitions, externships, workshops, community, admin tools, AI drafts; make the sidebar open smoothly on hover; test it all | **AI-drafted code** on the branch `feature/live-platform`: most of `server/src/`, `client/src/` (except Mustafa's 3D scene, layout and styles) and `api/draft-request.ts`, plus tests, sample data and doc updates. It is a working draft. Under AI Policy Level 2 the task owners must review it, rewrite the feature logic themselves and be able to explain every line before it merges | _pending: Sriyan (server), Mustafa (client)_ |
| 2026-12-25 | Claude Code (Claude Opus 5.6) | Anthropic | Build the screens students and mentors were still missing | **AI-drafted code** on the same branch: member profiles, the mentorship page and ending a mentorship, the session page, forgotten passwords, times grouped by day, similar mentors and confirmation messages (`server/src/recovery.rs`, `requests.rs`, `booking.rs`, `client/src/centers/`, `client/src/account/`), with tests and doc updates. Same rule as the row above: the owners review it, rewrite the logic and can explain it before it merges | _pending: Sriyan (server), Mustafa (client)_ |
| 2026-12-25 | Claude Code (Claude Opus 5.6) | Anthropic | Finish sign-in | **AI-drafted code** on the same branch: log out other devices, show password, Google and Apple buttons with their logos, returning to the right page afterwards, and two account mix-ups fixed (`server/src/auth.rs`, `providers.rs`, `client/src/account/`, `client/src/lib/providers.ts`), with tests. Same rule as the rows above | _pending: Sriyan (server), Mustafa (client)_ |
| 2026-12-25 | Claude Code (Claude Opus 5.6) | Anthropic | Keep going until everything in the PRD is built, then review it for mistakes | **AI-drafted code** on the same branch: admin reports with charts, adding and deleting people, editing workshops, deleting your own account, a credits line and contact section, a crash screen, a faster campus, security headers, and fixes for 19 problems that an AI code review found, such as guessable reset codes, dates that broke the page, and email flooding (`server/src/reports.rs`, `removal.rs`, `check.rs`, `notify.rs`, `client/src/admin/`, `client/src/ui/`, `vercel.json`), with tests and doc updates. Same rule as the rows above | _pending: Sriyan (server), Mustafa (client)_ |
| 2026-12-29 | Claude Code (Claude Opus 5.6) | Anthropic | Test every feature as each role, fix the real bugs, compare the site with the BPA rubric and get it ready to go live | **AI-drafted code** on the branch `fix/bpa-walkthrough`: the fixes explained in "Fixes from Dec. 29" below, the privacy page (`client/src/pages/Privacy.tsx`), new tests for the text filter and the login redirect, and README updates. Same rule as the rows above | _pending: Sriyan (server), Mustafa (client)_ |

MLA citations for the entries above:

- "Find and summarize the 2026-27 BPA V04 rules" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Check SpacetimeDB outside API calls" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a product vision and PRD for MentorshipMatch" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a build roadmap for MentorshipMatch" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a design and UI task list for Mustafa" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Summarize my tasks and explain the BPA AI policy" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Scaffold the MentorshipMatch server, client and deploy setup" prompt. Claude Code, Claude Opus 5.6, Anthropic, 22 Dec. 2026, claude.com/claude-code.
- "Draft the server logic, sign-in, onboarding and every screen's behavior on top of Mustafa's design" prompt. Claude Code, Claude Opus 5.6, Anthropic, 25 Dec. 2026, claude.com/claude-code.
- "Draft the missing student and mentor screens: profiles, mentorships, sessions and password reset" prompt. Claude Code, Claude Opus 5.6, Anthropic, 25 Dec. 2026, claude.com/claude-code.
- "Finish sign-in, including Google and Apple" prompt. Claude Code, Claude Opus 5.6, Anthropic, 25 Dec. 2026, claude.com/claude-code.
- "Find and close every remaining gap: admin tools, reports, account deletion, speed, accessibility and security" prompt. Claude Code, Claude Opus 5.6, Anthropic, 25 Dec. 2026, claude.com/claude-code.
- "Test every feature of Atria, fix the bugs, add a privacy page and check the BPA requirements" prompt. Claude Code, Claude Opus 5.6, Anthropic, 29 Dec. 2026, claude.com/claude-code.
- "Full-page sign-in and Google authentication" prompt. Codex, GPT-6, OpenAI, 27 Dec. 2026. Used for the campus session gate and login styling. Review pending.
- "Restyle login using a reference and sourced photo" prompt. Codex, GPT-6, OpenAI, 27 Dec. 2026. Login layout and email preference. Review pending.
- "Keep authentication card stable and defer password hints" prompt. Codex, GPT-6, OpenAI, 27 Dec. 2026. Form styling and validation. Review pending.
- "Split role selection from registration and use my ribbon" prompt. Codex, GPT-6, OpenAI, 27 Dec. 2026. Signup steps and background integration. Review pending.
- "Simplify onboarding before campus and add optional résumé dictation" prompt. Codex, OpenAI, 27 Dec. 2026. Setup flow and résumé input. Review pending.
- "Anchor the onboarding header and add custom choices" prompt. Codex, OpenAI, 27 Dec. 2026. Setup layout and topic selection. Review pending.
- "Campus-facing entrances and animated hall entry" prompt. Codex, OpenAI, 27 Dec. 2026. Three.js architecture, camera and navigation. Review pending.
- "Load halls during the entrance animation and crossfade" prompt. Codex, OpenAI, 27 Dec. 2026. Hall navigation and transition. Review pending.
- "Database-backed mentor profile with portrait cutout and match graphs" prompt. Codex, OpenAI. Profile UI, local portrait processing and portfolio schema. Review pending.
- "Refine mentor typography, iridescence, match visualization and availability" prompt. Codex, OpenAI. Profile styling, radar and calendar. Review pending.
- "Refine mentor profile experience, reviews, calendar and mentorship cards" prompt. Codex and OpenAI ImageGen. Profile presentation and mentorship card photography. Review pending.

- 27 Dec. 2026. OpenAI Codex (GPT-6). Dashboard and hall layout, navigation, chat popup, V04 review, text moderation, admin registration safeguards, résumé request shortcut, tests and schema documentation. Team review and sign-off pending.

- 28 Dec. 2026. OpenAI Codex (GPT-6). Mentor dashboard, charts, review stars, sidebar, weekly hours editor, booking logic, schema updates and local tests. Team review and sign-off pending.

- 28 Dec. 2026. OpenAI Codex (GPT-6). Mentor workflows, local database migration, inbox search, availability, meeting controls and competition prize previews. Team review and sign-off pending.

## Fixes from Dec. 29

What was wrong, and why each fix works. Whoever presents that part of the site should be able to explain it.

- **Text filter** (`server/src/moderation.rs`, `shared/moderation.mts`). The filter reads digits as letters to catch spellings like "sh1t", so "4:55" was read as a swear word and blocked. It now skips a number that stands alone and still reads digits inside a word.
- **Ribbon on the live site** (`vercel.json`). The ribbon is a small page shown inside our own pages. The security header `frame-ancestors 'none'` told browsers never to show our pages inside any page, even ours. `'self'` allows only our own site.
- **Returning after login** (`client/src/campus/pages.ts`, `client/src/account/MentorHome.tsx`). The list of pages a person can return to left out `/meeting`, and the mentor screen never looked at the link. Both now work, and links to other sites are still ignored.
- **Mentor settings** (`client/src/account/MentorHome.tsx`, `client/src/account/AccountSettings.tsx`). Password, other devices and account deletion were only in the campus panel, which mentors never see. The same block now also has a mentor page.
- **Reset links for mentors** (`client/src/main.tsx`). A logged-in mentor who opened a reset link got the overview. The router now lets that link through to the password form.
- **Ending a mentorship as a mentor** (`client/src/account/MentorHome.tsx`, `client/src/centers/ConferenceMessages.tsx`). The page with that button existed, but mentors couldn't open it. It now opens, and the contact details in Messages link to it.
- **Work history check** (`client/src/account/MentorProfile.tsx`). Browsers now need `|` escaped inside brackets in a pattern. Without that they ignored the whole check.
- **Call sound** (`client/src/centers/Room.tsx`). Browsers can hold sound back until a person clicks. Only the "Turn on sound" button started it. Now any click or key press does.
- **Lint error** (`server/src/competitions.rs`). `filter(..).next()` became `find(..)`, which does the same thing in one step.
