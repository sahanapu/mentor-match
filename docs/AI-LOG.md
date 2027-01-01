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
| 2026-12-30 | Claude Code (Claude Opus 5.6) | Anthropic | Test every button as a student, mentor, company, admin and visitor, on a computer and a phone, and fix the ones that did nothing or opened the wrong page | **AI-drafted code**: the fixes explained in "Fixes from Dec. 30" below and one new test for mentor alerts. Tested on a separate practice copy with made-up accounts. Same rule as the rows above | _pending: Mustafa (client), Sriyan_ |
| 2026-12-30 | Claude Code (Claude Opus 5.6) | Anthropic | Make all messages and every other feature work for real, with SpacetimeDB | **AI-drafted code**: everything that only lived in the browser moved to the database, as explained in "Browser data moved to the database" below (`server/src/chat.rs`, `forum.rs`, `entries.rs`, `filters.rs`, `progress.rs`, `client/src/centers/`, `client/src/lib/`, `client/scripts/`), with tests and doc updates. Same rule as the rows above | _pending: Sriyan (server), Mustafa (client)_ |
| 2026-12-30 | Claude Code (Claude Opus 5.6) | Anthropic | Test every remaining feature on SpacetimeDB, simplify the cluttered pages, and rewrite parts of the site that looked or read as generic | **AI-drafted code and text**: honest match scores, simpler pages, one color palette, 20 rewritten fictional mentor profiles, and the fixes explained in "Simpler pages and honest scores" below. Same rule as the rows above | _pending: Mustafa (client and design), Sriyan (server)_ |
| 2026-12-31 | Claude Code (Claude Opus 5.6) | Anthropic | Make every remaining part of the site work, then test each action in a browser as each kind of user | **AI-drafted code and text**: résumé reviews, cancellation alerts, session reminders, the offline message, and the fixes explained in "Résumé reviews, cancellations and reminders" below. Same rule as the rows above | _pending: Mustafa (client and design), Sriyan (server)_ |
| 2026-12-31 | Claude Code (Claude Opus 5.6) | Anthropic | Finish everything that is left and check it against the requirements | **AI-drafted code and text**: the fix for frozen pages and the server comments explained in "Frozen pages and server comments" below. Same rule as the rows above | _pending: Mustafa (client), Sriyan (server)_ |
| 2026-12-31 | Claude Code (Claude Opus 5.6) | Anthropic | Find the source of every picture, finish the server, then look at every page twice for clutter and for anything that looks or reads as AI-made | **AI-drafted code and text**: the picture credits, server fixes, tests and page changes explained in "Sources, server review and two page reviews" below. A second Claude agent reviewed the server code and found 13 problems. 11 are fixed. Same rule as the rows above | _pending: Sriyan (server), Mustafa (client and design)_ |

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
- "Test every button in Atria as each role and fix the broken ones" prompt. Claude Code, Claude Opus 5.6, Anthropic, 30 Dec. 2026, claude.com/claude-code.
- "Make every part of Atria work and test each action" prompt. Claude Code, Claude Opus 5.6, Anthropic, 31 Dec. 2026, claude.com/claude-code.
- "Finish everything until all requirements are met" prompt. Claude Code, Claude Opus 5.6, Anthropic, 31 Dec. 2026, claude.com/claude-code.
- "Rename the site to MentorshipMatch, clear the last bugs and put it live" prompt. Claude Code, Claude Opus 5.6, Anthropic, 1 Jan. 2027, claude.com/claude-code.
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

## Fixes from Dec. 30

Every button was pressed as each kind of user. These are the ones that failed, and why each fix works.

- **Opening a student as a mentor** (`client/src/account/MentorHome.tsx`). "Open" under My students and the back link used an address with only `with=` in it. The mentor screen picks its page from `tab`, found none and showed the overview. It now looks for `with` and `person` when the address names no tab.
- **Mentorship requests page** (`client/src/account/MentorHome.tsx`). The alert for a new request linked to `tab=requests`, which mentors didn't have. It is now a hidden page with the same request list.
- **Scoring a competition** (`client/src/account/MentorCompetitions.tsx`). "Manage competition" and "Judge submissions" kept the public page open, because the screen only checked the path. It now also checks that the address has no `tab`.
- **See their profile** (`client/src/ui/PersonLink.tsx`). Names are plain text for mentors, and that rule also removed links with their own words. Those links are back.
- **Mentor alerts** (`client/src/lib/notices.ts`). Some alerts sent mentors to student pages. Mentors now get links to their own dashboard, and the two alerts about finding mentors and challenges are only for other roles.
- **My requests shortcut** (`client/src/campus/CenterPreview.tsx`). Companies and admins have no Requests tab, so the shortcut is hidden for them.
- **Phone menu button** (`client/src/account/home.css`, `client/src/ui/activity.css`). The "My students" link wrapped under the menu button, and alerts covered that button for a few seconds. The link now sits beside it, and alerts open below it.

## Browser data moved to the database

Sample chats, meetings, challenge entries and forum posts used to exist only in the student's own browser, so nobody could answer them and they were gone on another device. Now each one is a row, and the files with sample data (`demos.ts`, `forumSamples.ts`, `demoExperience.ts`, `seen.ts`) are gone from the site.

- **Messages** (`server/src/chat.rs`, `client/src/lib/chats.ts`, `client/src/centers/ConferenceMessages.tsx`). The inbox lists mentorship and direct chats together. `CHAT_SEEN` keeps when each person last opened a chat. A chat is unread when the other person wrote after that time.
- **Mentor sidebar dots** (`client/src/account/MentorHome.tsx`). The sidebar was always given an empty list of counts, so mentors never saw that a message was waiting. It now counts unread chats, meeting requests and mentorship requests.
- **Project drafts** (`server/src/entries.rs`, `client/src/centers/ProjectEntry.tsx`). The form saves to `ENTRY_PROJECT` shortly after the typing stops, and once more when the page closes. The host can read the answers after it is handed in.
- **Bookmarks and named filters** (`server/src/entries.rs`, `filters.rs`), **reply likes** (`server/src/forum.rs`), **finished objectives and read alerts** (`server/src/progress.rs`). Each has a private table and a view that returns only the caller's rows. Likes show everyone the count, but not who liked.
- **Fictional mentors** (`client/scripts/demoMentors.ts`, `demoPeople.ts`, `seedDemo.ts`). `npm run seed:demo` adds them as normal accounts through the same reducers the site uses. The site labels them "Fictional profile" because their organization is "MentorshipMatch demo".

## Simpler pages and honest scores

- **Match scores** (`server/src/matching.rs`, `client/src/centers/MentorDetail.tsx`). A score only counts words the student and the mentor both have, and `reasons` lists them. The old card also drew charts from numbers worked out in the browser. Those are gone (`MatchRing.tsx`, `MatchRadar.tsx`, `mentorFit.ts`), so every number on the page comes from the database.
- **Mentor overview** (`client/src/account/MentorOverview.tsx`, `ActivityChart.tsx`). It starts with what is waiting for the mentor, then the next sessions. The chart counts real rows, and a sentence replaces it when there is nothing to count.
- **One look** (`client/src/centers.css` and the smaller style files). Every page uses the same few colors, set once as variables. The moving ribbon is only on the login screen.
- **Propose a time** (`client/src/centers/Schedule.tsx`). It showed a second calendar for editing open times, which Availability already has. Now it only has the form, with a link to Availability when there are no open times.
- **Slow computers** (`client/public/iridescent-ribbon/glass.js`, `client/src/Ripples.ts`). Without a graphics chip the login ribbon drew about 12 frames a second and the campus water fewer than 2, so clicks could be missed. Both add up slow frames, and after 1.5 seconds of them they stop moving.
- **People table on phones** (`client/src/admin/admin.css`). Words broke in half. The table now scrolls sideways.
- **AI draft button** (`client/src/lib/draft.ts`). It shows only when `VITE_REQUEST_DRAFTS` is `on`, because without an Anthropic key it could only fail.

## Résumé reviews, cancellations and reminders

- **Résumé reviews** (`server/src/resume_reviews.rs`, `client/src/centers/AskResume.tsx`, `ResumeReviews.tsx`). A student sends their saved résumé and one question to one mentor. The table keeps a copy of the résumé from that moment, so the mentor reads what the student sent. The copy is erased when the mentor answers or declines. The view `my_resume_reviews` returns only rows where the reader is the student or the mentor.
- **Who cancelled** (`server/src/cancellations.rs`). A booking only said that it was cancelled, so the site couldn't tell the other person without also telling the one who did it. A second table stores who called it off. It is a new table because a running database can take a new table but not a new required column.
- **Reminders** (`server/src/notify.rs`). When both people agree on a time, the server queues two emails for one hour before it. When a reminder's time comes, the server checks again that the session is still on. If it was cancelled, nothing is sent.
- **Requests page for mentors** (`client/src/account/RequestSettings.tsx`). The link for pausing requests went to a page without that setting. The setting now sits on the page itself.
- **Lost connection** (`client/src/ui/Offline.tsx`, `client/src/lib/action.ts`). Every page says when the connection drops. A button pressed while offline says that nothing was sent, and the form keeps its text.
- **AI draft** (`client/src/centers/RequestForm.tsx`). The student can write and send while a draft is on its way. If they typed something in the meantime, the draft is offered beside their note and never replaces it.
- **Keyboard and screen readers** (`client/src/ui/Modal.tsx`, `ui/Frame.tsx`, `centers/SlotPicker.tsx`). Closing a window puts the focus back on the button that opened it. Calendar days are read out in full, and gray text is darker so it is easier to read.

## Frozen pages and server comments

- **Frozen pages** (`client/src/Dashboard.tsx`, `client/public/iridescent-ribbon/start.js`). The login screen's moving ribbon started on every page load, even for people already logged in, because the page showed the login screen until the server answered. On a computer without a graphics chip, that froze the page for up to 37 seconds in our test. The ribbon now waits until the server says that nobody is logged in.
- **Computers without a graphics chip** (`client/src/campus/Buildings.tsx`, `client/src/campus.css`). The browser can be asked for 3D drawing only if it would be fast (`failIfMajorPerformanceCaveat`). When the answer is no, the login screen shows still colors and the campus shows `campus-flat.webp`, a picture of our own 3D scene. The labels are placed in percent of that picture, so they stay on their buildings at any window size.
- **Server comments** (`server/src/*.rs`). Every table, view, reducer and procedure now has a comment that says what it does and who may use it. 25 of the 192 had none. No server code changed.
- **Unused pictures**. Six files that no page used and that had no source were removed from `client/public`: `mentorship-career.jpg`, `mentorship-pair.jpg`, `mentorship-portfolio.jpg`, `experience-html5.svg`, `experience-react.svg` and `campus-small.webp`.

## Sources, server review and two page reviews

- **Picture credits** (`docs/WORKS-CITED.md`). Every photo now names its photographer and page. Three portraits that didn't fit the fictional mentor's name were swapped for credited ones. `faces.jpg` had no source, so it is gone. Five items still need an answer from Mustafa, and they are listed there.
- **Emails to professors** (`server/src/outreach.rs`). A student needs a finished profile before an admin can review a letter. The professor's reply goes to the student's own address. If the server stops in the middle of sending, an admin can handle the letter again after 10 minutes. Approving and turning down a letter are both written to the audit log. Students can delete letters that were sent or turned down.
- **Text filter** (`server/src/moderation.rs`, `shared/moderation.mts`). It joined the letters of words that stand next to each other, so "graded as S tier" and a résumé with star bullets were blocked. It now checks each word, spaced-out letters and whole phrases, and ignores a star at the start of a word. In a long text it says which line to fix.
- **Deleted accounts** (`server/src/removal.rs`, `notify.rs`). Anyone with a session coming up with that person gets an email, because the session itself disappears. Deleting a discussion also closes reports about its replies.
- **Ended mentorships** (`server/src/requests.rs`, `reviews.rs`). Ending one also cancels meetings planned in the direct chat. A review no longer asks for a message first when that chat is already closed.
- **Competitions and externships** (`server/src/competitions.rs`, `externships.rs`). If a student turns down a mentorship spot, the host can offer it to someone else. When a company is suspended, applications still waiting are declined. Judges can report an entry.
- **Tests** (`server/src/tests/outreach.rs`, `leaving.rs`, `mine.rs`). New tests cover the letters, people who leave, and that each person's views return only their own rows.
- **One menu arrow** (`client/src/ui/shared.css`). Every menu now draws the same arrow with space around it. The browser's own arrow touched the edge of the box.
- **Empty charts** (`client/src/admin/Charts.tsx`). A chart with no numbers showed an empty grid from 0 to 1. Now it is one sentence.
- **Work history** (`client/src/centers/MentorDetail.tsx`, `client/src/account/MentorProfile.tsx`). The mentor's own preview and the page students see put the two lines in opposite order. Both now show the role or project first.
- **Phones** (`client/src/centers.css`, `client/src/account/home.css`). Tabs line up on the left instead of in a grid, and titles sit level with the menu button.

## New name and the last check before launch

- **Name** (`client/src`, `server/src`, `README.md`). The site was called Atria until Jan. 1, 2027. It now has the name of the BPA topic, MentorshipMatch. Prompts quoted in this log keep the words that were used. The style class `.atria` and the sample logins at `atria.test` also stay, because people never see the first and existing test accounts use the second.
- **Name in the hall sidebar** (`client/src/centers/hall-sidebar.css`). The longer name stuck out of the sidebar on windows between about 940 and 1330 pixels wide. The text is now 20 pixels instead of 24, which fits at every width we measured.
- **Going back to the campus** (`client/src/Dashboard.tsx`). The page stays covered until the 3D scene is ready, and then the camera flies out. On a slow computer that took up to 13 seconds. It now waits 2 seconds for the scene and then shows the page without the flight.
- **Outreach steps** (`client/src/campus/CenterPreview.tsx`). The text said that the site drafts an email for you and that you can only send it yourself. It now says what the page does: a short starting email from your profile, and an admin can send it for you.
- **Uploads to Vercel** (`.vercelignore`). Vercel's command line tool doesn't read `.gitignore`, so it also sent about 10,000 build files from `server/target`, more than the free plan allows in a day. This file lists what to leave out.
