# Mustafa: Design & UI Task List

> **Owner:** Mustafa (12345mustafa54321) · **Role:** design system and every screen · **Teammates:** Sriyan (server), sahanapu (docs, content, testing)
> **Deadline:** feature freeze **Tue Jan 12**, submission **Jan 14** (BPA deadline Jan 15, 11:59 p.m. ET)
> **Your tasks:** 25 of 66. The team roadmap (`docs/product-roadmap.md`) is the source of truth; tick boxes in both places.

## Start here (paste this into your coding agent)

> "Read docs/team/mustafa.md, then the sections of docs/prd.md it lists for my current task. I am Mustafa and I own design and UI for MentorshipMatch, our BPA V04 entry. Find my first unchecked task whose dependencies are done. Explain the approach, scaffold the files, then review and debug what I write. I write the final component logic and styling. After each task: run its Verify step, tick it here and in docs/product-roadmap.md, and add a row to docs/AI-LOG.md describing the help you gave."

## Brief for the agent

**What we are building.** MentorshipMatch matches high school and college students with mentors and writes the request for them. Students get ranked mentors with reasons, send an AI-drafted note, book a slot, chat live and leave reviews. Mentors run competitions, companies post externships, admins handle flags and reports. Full spec: `docs/prd.md`.

**The one moment that must feel great.** A student adds a project and interests, sees three ranked mentors with a reason each, taps one, gets a drafted note, edits a line, sends it, and the mentor sees it appear live. Every UI decision should make that path faster and clearer.

**Rules that decide the score** (BPA V04, WSAP 2026-27 pp. 63-70):
- **AI is allowed with citation (Level 2), but the work must be substantially Mustafa's.** Help by planning, scaffolding, reviewing and debugging; Mustafa writes and finalizes. Log every assist in `docs/AI-LOG.md`. Judges ask about the code, so Mustafa must be able to explain every component.
- **No downloaded code for a major component.** No admin templates, UI kits that supply whole screens, booking widgets or chat kits. Small helpers are fine and must be cited in `docs/WORKS-CITED.md`: react-router, react-hook-form, zod, recharts, lucide-react, the two font packages.
- **Images:** our own, or licensed with the source page credited. Prefer illustration-free layouts and real UI over stock photos.
- **The footer on every page** shows chapter, team names, theme, school, city, state, year (sahanapu fills the values in TASK-043; you build the slot in TASK-007).

**How screens talk to the server (Sriyan builds this side):**
- `client/src/lib/conn.ts` sets up the single SpacetimeDB connection. Read its status with `const { isActive } = useSpacetimeDB()` from `spacetimedb/react`. Show a "Reconnecting..." banner and disable actions while `isActive` is false.
- `client/src/module_bindings/` is generated from the server (`npm run gen`). Call reducers and read tables and views through it. Never edit these files.
- `useAuth()` and `<RequireRole roles={[...]}>` come from TASK-013. Use them; do not write your own auth checks.
- Reducers return an error string on failure. Show it in a toast or under the field it is about.
- Read data with the hooks in `client/src/lib/data.ts`. With no server running, `npm run dev` fills them with the made-up rows in `client/src/fixtures/`. Those rows are left out of the built site.

**Every data screen has four states** (PRD §8): **Loading** (skeletons shaped like the final layout), **Empty** (one plain sentence plus one next-step button), **Populated**, **Error** (what happened plus Retry). Every action confirms with a toast.

## Your starting point

Every screen you own already opens, looks right and shows data. **None of the buttons that save something work yet. That part is yours.** Change any of the layout or words too: it is a start, not a rule.

**See it:** run `npm run dev` in `client/`. Use "View as" in the bottom left corner to switch between student, mentor, company and admin. `/dev/ui` shows every component.

**Find what is left:** run `grep -rn "TODO TASK" client/src`. Each note names the server function to call and its rules. Pressing an unfinished button shows "Not hooked up yet" and the function's name.

**How to finish a button.** This example removes a time slot (TASK-019). Read it until you can explain each line, then write yours:

```tsx
const removeSlot = useReducer(reducers.removeSlot); // from 'spacetimedb/react' and '../../module_bindings'
const toast = useToast();

async function remove(slotId: bigint) {
  try {
    await removeSlot({ slotId });
    toast('Time removed');
  } catch (error) {
    toast((error as Error).message, 'error'); // the server's own words, like "That time was just taken."
  }
}
```

You don't update the list yourself. The server changes the row, and the page redraws.

| Screen | What is there | What you write |
|---|---|---|
| Sign up, Log in (014) | Fields, role picker, layout | Field checks in `lib/validation.ts`, both calls, where to go next |
| Onboarding (016) | Three steps for students and for mentors | A check on each step, saving, first time slots |
| Profile (017, 037, 048) | Everything, read live | Compare it with your task and adjust |
| Availability (019) | Week view, add form, limit | Add, remove, save settings, errors next to the field |
| Mentors (022, 024) | Search, filters, sorting, reasons, top match | Highlight the top three, measure the speed |
| Request (027) | Both boxes, mentor card | The draft with its 8 second limit, saving it, sending |
| Dashboard (028) | A page for each role | Accept, decline, take back |
| Booking (032) | Week picker, mode, confirmation | Book, cancel, mark done, show the room link |
| Chat (035) | Live thread | Sending, character count, no jump while reading old messages |
| Review (037) | Stars that work by keyboard, form | Sending |
| Admin (041, 042, 053) | Six screens, report window, warnings | Every action, showing what was flagged, the charts, form checks |
| Competitions (047) | List, detail, entry form, host view | Every action, choosing the top three |
| Externships (050) | List, detail, apply form, applicants | Every action |
| Tracks (052) | Lessons, progress, quiz, finished banner | Sending answers, showing the score, markdown |

**Copy this one:** Mentors is the most complete example. Read `pages/Mentors.tsx`, then `features/mentors/mentors.ts` and its test.

## Design system

From PRD §9. Contrast ratios were measured; do not lighten text colors.

| Token | Value | Use | Contrast on white |
|---|---|---|---|
| `--color-primary` | `#2344C4` | Buttons, links, focus ring | 7.79:1 |
| `--color-primary-hover` | `#1A3399` | Hover and pressed | 10.62:1 |
| `--color-accent` | `#C2410C` | Badges, highlights, sparingly | 5.18:1 |
| `--color-text` | `#14172B` | Body text | 17.69:1 |
| `--color-text-muted` | `#4A5068` | Secondary text | 7.96:1 |
| `--color-surface` | `#F5F7FB` | Cards, panels | background |
| `--color-border` | `#D9DEEA` | Dividers only | decorative |
| `--color-border-strong` | `#767E96` | Input borders | 4.04:1 (3:1 needed) |
| `--color-success` / `-warning` / `-error` | `#1F7A4D` / `#8A5300` / `#B42318` | Status text and icons | 5.32 / 6.33 / 6.57 |

**Type:** Fraunces (headings) and Inter (body), self-hosted via `@fontsource-variable/fraunces` and `@fontsource-variable/inter`. Body 16px minimum, line-height 1.6; headings 1.2. Scale `.75 / .875 / 1 / 1.125 / 1.25 / 1.5 / 1.875 / 2.25 rem`.
**Space and layout:** 4px base; 24px between cards; 48px between sections; content max width 1120px. Mobile first, breakpoints 640 / 768 / 1024px.
**Components:** Button 36px (sm) / 44px (md) tall, radius 10px. Input 44px tall, 1px `--color-border-strong`, radius 8px, error text below. Card radius 14px, padding 20px, shadow `0 1px 2px rgb(20 23 43 / .06)`. Modal max 480px, focus trapped, Esc closes. Focus ring 3px solid primary with 2px offset (white on blue backgrounds), on every interactive element.
**Feel:** encouraging, credible, straightforward. Generous white space, one confident blue, the warm accent used sparingly. No feed noise, no dark patterns, no tiny gray text, no hype copy. Respect `prefers-reduced-motion`.

**Rubric rows your work scores** (technical rubric, WSAP pp. 66-69): Layout Clarity, Design Aesthetic, Performance Optimization, Writing Quality, Contrast, Navigational Links, Form Instructions and Feedback, Cross-Browser/Platform, Search Feature Usability, Web-Based Reports (charts), Admin Data Control (screens). Aim for the "Above Expectations" column on each.

## Your tasks, in order

Legend: **Needs** = what must be merged first (Sriyan's tasks are server work). If a need is not merged yet, use a fixture and wire it later.

### Phase 0: Foundation (Dec 21-23)

- [ ] **TASK-004**: Tailwind v4 and design tokens
  Needs: TASK-001 · Files: `client/src/styles/app.css`, `client/vite.config.ts`, `client/src/main.tsx` · PRD: § Design System
  Done when: `@tailwindcss/vite` is set up, the `@theme` block and CSS variables above exist, both fonts load. Verify: a test page shows every color token and both fonts.
- [ ] **TASK-005**: UI primitives: Button, Input, Card, Modal, Badge, Toast
  Needs: TASK-004 · Files: `client/src/components/ui/*.tsx`, `client/src/pages/DevUi.tsx` · PRD: § Design System > Component Specifications
  Done when: every variant, size and state exists; Modal traps focus and closes on Esc; Toast lives in an `aria-live="polite"` region. Verify: `/dev/ui` shows all of them and Tab reaches every control with a visible ring.
- [ ] **TASK-007**: App shell and routes
  Needs: TASK-001 · Files: `client/src/App.tsx`, `client/src/pages/*.tsx`, `client/src/components/Layout.tsx`, `vercel.json` · PRD: § UI/UX Requirements
  Done when: every route in PRD §8 exists as a placeholder, header nav works, footer has the credits slot, 404 page exists, deep links survive refresh. Verify: visit and refresh every route.

### Phase 1: Accounts & Profiles (Dec 23-27)

- [ ] **TASK-014**: Sign up and log in pages
  Needs: TASK-012, TASK-013 · Files: `client/src/pages/Signup.tsx`, `client/src/pages/Login.tsx`, `client/src/lib/validation.ts` · PRD: § API Specification (register, login)
  Done when: react-hook-form + zod mirror the server rules (password 10+ chars with a letter and a digit), errors show inline before submit, role picker works, lockout message shows. Verify: sign up, log out, log back in; a weak password is caught in the browser.
- [ ] **TASK-016**: Onboarding flow
  Needs: TASK-015, TASK-018 · Files: `client/src/pages/Onboarding.tsx`, `client/src/features/onboarding/*`
  Done when: 3 steps with a progress indicator; students add interests, goals (with visibility) and a project; mentors add field, capacity and first slots. Verify: a new user finishes in under 60 seconds.
- [ ] **TASK-017**: Profile page and visibility toggles
  Needs: TASK-015 · Files: `client/src/pages/Profile.tsx` · PRD: § Functional Requirements FR-004, FR-005
  Done when: public fields show, private fields appear only when the view returns them, badge and review sections are stubbed. Verify: a goal set to private disappears for another account live.
- [ ] **TASK-019**: Mentor availability screen
  Needs: TASK-018 · Files: `client/src/features/availability/*`, `client/src/pages/Dashboard.tsx`
  Done when: a week view adds and removes slots; capacity toggle and number work; reducer errors (overlap, past time) show inline. Verify: a slot added here appears on the mentor's profile in another browser instantly.

### Phase 2: Matching & the Magic Moment (Dec 27-30)

- [ ] **TASK-022**: Mentors page with live search and filters
  Needs: TASK-015, TASK-018 · Files: `client/src/pages/Mentors.tsx`, `client/src/features/mentors/*` · PRD: FR-007
  Done when: search by name, field or interest filters as you type; filters for level and "accepting"; all four states, including "no results" with a next step. Verify: no visible lag with seed data.
- [ ] **TASK-024**: Ranked matches UI
  Needs: TASK-023 · Files: `client/src/features/mentors/RankedList.tsx`
  Done when: top 10 from `mentor_recommendations`, top 3 highlighted, each card shows its reason line. Verify: renders in under 300 ms (React Profiler).
- [ ] **TASK-027**: Request composer
  Needs: TASK-025 (TASK-009 stub works until TASK-026) · Files: `client/src/pages/RequestComposer.tsx` · PRD: § API Specification > `/api/draft-request`
  Done when: project summary field, "Draft my note" button with a loading state, editable draft, 8-second timeout that shows "Draft unavailable, write your own note" and an empty editor, Send. Verify: works with the function off and on.
- [ ] **TASK-028**: Student and mentor dashboards
  Needs: TASK-025 · Files: `client/src/pages/Dashboard.tsx`, `client/src/features/dashboard/*`
  Done when: students see requests with live status; mentors see incoming requests appear live with Accept and Decline. Verify: a request sent in one browser shows in the mentor's browser in under 1 second.

### Phase 3: Sessions, Chat & Reviews (Dec 30-Jan 2)

- [ ] **TASK-032**: Booking page
  Needs: TASK-031, TASK-033 · Files: `client/src/pages/Booking.tsx`
  Done when: week slot picker, Video or Chat toggle, confirmation screen with the room link, "That time was just taken" handled gracefully. Verify: a booked slot disappears for other students instantly.
- [ ] **TASK-035**: Chat page
  Needs: TASK-034 · Files: `client/src/pages/Chat.tsx`
  Done when: live thread, composer with character count (2,000 max), new messages announced via `aria-live`, auto-scroll that does not jump while reading history. Verify: messages appear in the other browser in under 1 second.
- [ ] **TASK-037**: Review page and reviews on profiles
  Needs: TASK-036 · Files: `client/src/pages/Review.tsx`, `client/src/pages/Profile.tsx`
  Done when: keyboard-accessible star rating, comment, public or private toggle; profile shows public reviews and the average. Verify: a private review is hidden from another account.

### Phase 4: Safety & Admin (Jan 1-4)

- [ ] **TASK-041**: Admin panel screens and flag menu
  Needs: TASK-039, TASK-040 · Files: `client/src/pages/admin/*`, `client/src/components/FlagMenu.tsx` · PRD: FR-012 to FR-014
  Done when: Users (search, suspend, role), Flags queue, Content, Audit log; confirmation dialog on every destructive action; flag menu on profiles, messages and reviews. Verify: a non-admin gets 403 on every `/admin` route.
- [ ] **TASK-042**: Reports with live charts
  Needs: TASK-040 · Files: `client/src/pages/admin/Reports.tsx` · PRD: FR-015
  Done when: recharts for signups per week by role, requests sent vs accepted, sessions completed, average rating, open flags; each chart has a title, axis labels and a text summary so it reads without color. Verify: charts update live when a new request is sent.

### Phase 5: Proof of Skill (Jan 4-11)

- [ ] **TASK-047**: Competition screens
  Needs: TASK-046 · Files: `client/src/pages/Competitions.tsx`, `client/src/pages/CompetitionDetail.tsx`
  Done when: list, detail with countdown to the deadline, submit form; host view with scoring and Close. Verify: closing awards badges that show on student profiles.
- [ ] **TASK-048**: Badges on profiles and request cards
  Needs: TASK-046 · Files: `client/src/components/BadgeList.tsx`
  Done when: badges show on profiles and on student cards in the mentor's request list. Verify: a mentor sees a requesting student's badges before accepting.
- [ ] **TASK-050**: Externship screens
  Needs: TASK-049 · Files: `client/src/pages/Externships.tsx`, `client/src/pages/ExternshipDetail.tsx`
  Done when: list, apply form (statement 50-1,500 characters with a live count), company applicant view, live status. Verify: a decision appears for the student instantly.
- [ ] **TASK-052**: Track screens
  Needs: TASK-051 · Files: `client/src/pages/Tracks.tsx`, `client/src/pages/TrackDetail.tsx`
  Done when: module reader (markdown via `react-markdown`, no raw HTML), quiz, "badge earned" screen. Verify: passing all modules shows the badge on the profile.
- [ ] **TASK-053**: Admin track editor
  Needs: TASK-051 · Files: `client/src/pages/admin/Tracks.tsx`
  Done when: create tracks, modules and questions with validation. Verify: a new track appears for students live.

### Phase 6: Polish & Submit (Jan 11-15)

- [ ] **TASK-055**: Home page
  Needs: TASK-005, TASK-007 · Files: `client/src/pages/Home.tsx`
  Done when: clear value proposition, a walkthrough of the magic moment, "Find a mentor" and "Become a mentor" buttons. Verify: Lighthouse mobile Performance 90 or higher.
- [ ] **TASK-056**: States pass
  Needs: all screens · Files: `client/src/pages/*.tsx`
  Done when: every data screen has loading, empty, error and populated states; every action toasts. Verify: per-screen checklist in the PR.
- [ ] **TASK-057**: Accessibility pass
  Needs: all screens · Files: `client/src/**/*`
  Done when: axe DevTools shows zero serious issues, the magic moment works keyboard-only, every input has a label, focus is always visible. Verify: Lighthouse Accessibility 95 or higher.
- [ ] **TASK-058**: Performance pass
  Needs: all screens · Files: `client/src/App.tsx`, `client/public/*`
  Done when: routes are code-split, images are WebP/AVIF with `srcset`, below-the-fold content lazy loads, initial JS under 200 KB gzipped. Verify: Lighthouse mobile 90 / 95 / 95 on Home, Mentors and Dashboard.

## Working agreement

- **Branch per task:** `task-0NN/short-name` → pull request → Sriyan reviews → merge. Small PRs merge faster.
- **Commit as yourself:** run `git config user.email` in this repo and make sure it is the email on your GitHub account, so the history shows your work.
- **Log AI help:** one row per session in `docs/AI-LOG.md` (date, tool and model, what was asked, what was used, reviewed by Mustafa).
- **Cite as you go:** add every package, font and icon set to `docs/WORKS-CITED.md` in MLA when you install it.
- **Blocked on the server?** Open a GitHub issue for Sriyan naming the reducer or view you need, keep building against a fixture.
- **Daily:** pull `main`, run `npm run gen` if the server changed, check the status line in `docs/product-roadmap.md`.

## Agent prompts

**Resume:**
> "Read docs/team/mustafa.md. Find my first unchecked task whose Needs are merged. Read only the PRD sections it lists. Summarize what is left and review my current code before I continue."

**Review before a PR:**
> "Review my changes for TASK-0NN against its Done-when and Verify lines, the design system in docs/team/mustafa.md, and the four-states rule. List problems; do not rewrite the files."

**Design check:**
> "Check this screen against the design system: tokens only (no raw hex), contrast, 44px touch targets, focus ring, spacing scale, mobile layout at 375px. List fixes."
