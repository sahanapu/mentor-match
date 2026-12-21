# Project Constitution

> Version: 1.0.0 | Last Updated: 2026-12-20
> Project Type: single-app (SpacetimeDB module + web client)
> Purpose: BPA 2026-27 **V04 Virtual Web Application Team** entry. Topic: **MentorshipMatch: Student-to-Professional Mentorship Platform**.

Every rule below comes from the official BPA 2026-27 documents. Sources are cited by document and page:

- **WSAP** = 2026-2027 WSAP Guidelines v1.0 (V04 section, pages 63-70)
- **AI** = BPA Artificial Intelligence Usage & Citation Policy (adopted 6-25-26)
- **AIP** = BPA Academic Integrity Policy (WSAP page 317)
- **S&R** = 2026-2027 Secondary/Postsecondary Style & Reference Manual v1.0

The source PDFs are in Michigan BPA's public folder: https://drive.google.com/drive/folders/1JlaWBowK7k9BRKQQOe5cOfgiqy40jjx_ . Do not commit the PDFs to this public repo. BPA allows copies "for contestant and/or event use only."

Two gates decide everything. If a judge answers NO to either, the entry scores **zero** (WSAP p.66, p.70):
1. Did the team follow the topic?
2. Did the team follow the Copyright/Fair Use Guidelines and the AI Usage & Citation Policy?

## Key Dates and Scoring

| Item | Detail | Source |
|------|--------|--------|
| Event registration | Closed Dec 1, 2026, 11:59 p.m. ET ($20 per team, advisor registers at register.bpa.org). **Confirm with our advisor that we are registered.** | WSAP p.63 |
| Submission | **Jan 15, 2027, 11:59 p.m. ET** at upload.bpa.org. Team captain submits only. File name `V04-TeamID.pdf` | WSAP p.63-64 |
| Site must be live | On Jan 15, 2027, and through judging | WSAP p.64 |
| Presentation | Videoconference: 3 min setup, 10 min presentation (cut off at 10), 5 min judge questions. At least 2 original team members present | WSAP p.64, p.70 |
| Team size | 2-4 contestants | WSAP p.63 |
| Scoring | Technical /590 + Presentation /155. Top combined scores are invited to NLC | WSAP p.64, p.69-70 |

**What goes in the one combined PDF:** clickable URL to the site, written description of the project, source code (zipped root folder), database schema, Works Cited (MLA), signed BPA Release Form(s), and the AI Usage & Documentation Form signed by every member (WSAP p.63-64, AI p.3).

## Competition Compliance

### Build the Required Topic Features

```yaml
level: L1
check: The app implements every required feature of the MentorshipMatch topic - user registration and login; mentor and mentee profiles listing academic interests and career goals; browse and request mentors; schedule video or chat sessions; leave reviews after meetings; an admin panel to manage users and flag inappropriate activity
scope: "**/*"
message: A required topic feature is missing. "Team followed the topic" is a yes/no gate; NO scores zero.
```

Optional extras the topic names: recommendation algorithm, industry group forums, resume review requests, email notifications. Build required features first.
Source: WSAP p.63, p.66.

### No CMS or Site-Builder Frameworks

```yaml
level: L1
pattern: "(wordpress|drupal|joomla|dotnetnuke|wix|squarespace|webflow)"
scope: "**/{package.json,composer.json,Cargo.toml,*.csproj}"
message: Application frameworks like WordPress, Drupal, Joomla and DotNetNuke are prohibited.
```

Helper packages for components and menus are allowed. The event tests whether we can write code and use a database.
Source: WSAP p.64.

### No Downloaded Code for a Major Component

```yaml
level: L1
check: No major feature (session booking, admin panel, login/registration flow, messaging, reviews, search) comes from downloaded third-party code, a template, or an embedded widget such as a Calendly booking embed or a prebuilt admin dashboard. Small helper libraries are fine and must be cited
scope: "**/*"
message: Third-party code for a major component is not permitted. Code must be the original work of the team.
```

Source: WSAP p.64.

### Past Winners Are Reference Only

```yaml
level: L1
check: No code, text, schema or design assets are copied from other teams' entries, including past national winners' public repos, or from any team member's own projects from earlier years
scope: "**/*"
message: Copying another entry, or reusing your own past project, violates the originality rule and the Academic Integrity Policy.
```

Looking at past winners to understand the quality bar is fine. Copying from them is not.
Source: WSAP p.64 ("Code must be the original work of the team"), AIP p.317 (self-plagiarism).

### Real Database, No Flat Files

```yaml
level: L1
check: All application data (users, profiles, mentor requests, sessions, reviews, flags) lives in SpacetimeDB tables. JSON, CSV, or browser localStorage is never the source of truth for app data
scope: "**/*"
message: Flat files may not be used for data storage.
```

Source: WSAP p.63 (competency 1), p.67 (Database Use).

### Required Site Credits

```yaml
level: L1
check: The live site shows chapter name, all team member names, theme, school, city, state and year (any format, any location, e.g. footer or About page)
scope: "client/**"
message: Site is missing required chapter/team/school/city/state/year information.
```

Source: WSAP p.64.

### Cite Every Source

```yaml
level: L1
check: docs/WORKS-CITED.md lists, in MLA format per the Style & Reference Manual, every image, icon set, font, library, API, data source and AI tool used, including the team's own work
scope: "docs/WORKS-CITED.md"
message: Uncited source. Uncited work is a copyright/integrity violation and can disqualify the entry.
```

Source: WSAP p.64, p.66, S&R p.67 (Works Cited), AIP p.317.

### Images Follow Fair Use Limits

```yaml
level: L2
check: Images are our own, licensed, or used within S&R limits - credit the page where the image was posted (not Google); no more than five images by one artist or photographer without permission; from a collection, no more than 15 images or 10 percent, whichever is less
scope: "client/**"
message: Image use exceeds the Fair Use limits or lacks a source credit.
```

Source: S&R p.77, p.79.

### Release Forms for People and Work

```yaml
level: L2
check: A signed BPA Release Form exists for every person, team members included, whose image or work appears in the project
scope: "**/*"
message: Missing BPA Release Form.
```

Source: WSAP p.64.

### BPA Logo Follows Graphic Standards

```yaml
level: L3
check: If the BPA logo is used - keep the line separator, never stack the mark and words, use a one-color version on photos or contrasting backgrounds, and keep the official colors
scope: "client/**"
message: BPA logo use breaks the Graphic Standards.
```

Source: WSAP p.65, S&R p.74.

## AI Use and Integrity

V04 is **AI Policy Level 2: Permitted with Citation**. AI can help, but the final work must be "substantially the competitor's own," and AI "may not generate the entry in whole" (AI §3, §5).

### Log Every AI Use

```yaml
level: L1
check: Every use of a generative AI tool (Claude, ChatGPT, Copilot, Gemini, Cursor, etc.) has an entry in docs/AI-LOG.md with date, tool and model/version, developer, what was asked, what was used, and which team member reviewed it
scope: "docs/AI-LOG.md"
message: Undisclosed or uncited AI use violates the BPA Honor Code (penalty or disqualification).
```

The log becomes the AI Usage & Documentation Form (every member signs a copy) and the MLA citations: `"Prompt description" prompt. Tool, Version, Developer, Date, URL.` Autocomplete, spell check and search engines are routine tools and need no citation.
Source: AI §2, §5, §7, AI p.3.

### Team Writes the Substance

```yaml
level: L1
check: AI output is limited to scaffolding, debugging, review, and drafting that a team member then rewrites. Every team member authors real parts of the application, and commits use each member's own GitHub account so history shows who built what
scope: "**/*"
message: AI may not generate the entry in whole; final work must be substantially the team's own.
```

Source: AI §3, §5; WSAP p.63-64 (competencies 3 and 7: delegation and an audit trail).

### Every Line Is Explainable

```yaml
level: L1
check: No code is merged unless at least one team member can explain what it does and why, in their own words
scope: "**/*"
message: Judges scrutinize source code and ask questions about it. Unexplainable code costs Code Structures and Interview points and invites an integrity review.
```

Source: WSAP p.64, p.70 (Code Structures, Interview Responses).

### No Outside Authors

```yaml
level: L1
check: No content or code is created by anyone outside the registered team (advisors, parents, alumni, friends)
scope: "**/*"
message: Letting another person create content for the team violates the Academic Integrity Policy.
```

Source: AIP p.317.

### Protect Data Given to AI Tools

```yaml
level: L1
check: No personally identifiable, confidential or copyrighted information is pasted into public AI tools. Test and demo data is invented
scope: "**/*"
message: Do not enter PII, confidential or copyrighted material into public AI tools.
```

Source: AI §6.

### Verify Every AI Fact and Source

```yaml
level: L1
check: Every fact, statistic or citation that came from an AI tool is checked against the real source before it is used
scope: "docs/**, client/**"
message: Fabricated or unverifiable citations are a violation.
```

Source: AI §6, AIP p.317.

## Security

### Hash Passwords

```yaml
level: L1
check: Passwords are hashed with a strong algorithm (argon2 or bcrypt) and never stored, logged, returned to the client, or compared in plain text
scope: "server/**"
message: Plain-text password handling. The rubric scores password hashing and sensitive-data encryption.
```

Build registration and login ourselves so the code is ours to explain (see "No Downloaded Code for a Major Component").
Source: WSAP p.67 (Data Encryption, Sensitive Data Encryption), p.69 (Core User Features).

### No Hardcoded Secrets

```yaml
level: L1
pattern: "(api_key|apikey|secret|password|token|credential)\\s*[:=]\\s*['\"][^'\"]{8,}['\"]"
scope: "**/*.{ts,tsx,js,rs,cs,json,yaml,yml}"
exclude: "**/*.test.*, **/*.spec.*, .env.example"
message: Hardcoded secret detected. Use environment variables.
```

This repo is public. A committed key is a leaked key.

### Role Checks in Every Reducer

```yaml
level: L1
check: Every reducer that changes data checks the caller's identity and role (mentee, mentor, admin). Admin reducers reject non-admins. Users can only edit their own profile, requests and reviews
scope: "server/**"
message: Missing access control. The rubric scores role-based Database Access Control and Security Functionality.
```

Source: WSAP p.67 (Database Access Control), p.68 (Security Functionality).

### Sensitive Tables Stay Private

```yaml
level: L1
check: Tables holding password hashes, emails, contact details, flags or private messages are not marked public. Clients get only the rows they are allowed to see, served through views, reducers or procedures that check the caller
scope: "server/**"
message: Sensitive table is public. Any client could read every row.
```

SpacetimeDB's row-level filters are still unstable and, per the 2.11 SDK source, not enforced. Never rely on them; keep sensitive tables private instead.
Source: WSAP p.68 (Content Visibility Control, Security Functionality).

### Validate Input Twice

```yaml
level: L1
check: Every form is validated in the client (instant feedback) and again in the reducer (the real check)
scope: "**/*"
message: Missing client-side or server-side validation. "Above expectations" requires both.
```

Source: WSAP p.67 (Form Validation).

### Encrypted Transport Only

```yaml
level: L1
pattern: "(ws|http)://(?!localhost|127\\.0\\.0\\.1)"
scope: "client/**/*.{ts,tsx,js,jsx}"
message: Unencrypted connection. Use wss:// and https:// outside local development.
```

Source: WSAP p.67 (Sensitive Data Encryption).

### Users Control Content Visibility

```yaml
level: L2
check: Users can mark their content (profile details, reviews, posts) public or private, and every query respects that setting
scope: "**/*"
message: Content visibility is not configurable or not enforced.
```

Source: WSAP p.68 (Content Visibility Control).

### Audit Admin Actions

```yaml
level: L2
check: Admin add/modify/delete actions and flags are recorded in an audit table (who, what, when). Destructive admin actions ask for confirmation
scope: "**/*"
message: Admin actions are not audited. "Above expectations" asks for audit logging and confirmation prompts.
```

Source: WSAP p.68 (Admin Data Control, Admin Functions Operate, Security Functionality).

### Sessions Survive Reloads

```yaml
level: L2
check: Login state survives a page reload and a new tab, with a fallback when cookies or storage are unavailable
scope: "client/**"
message: Session state is lost or relies on one storage method only.
```

Source: WSAP p.67 (Session State Management).

## Architecture

### All Writes Go Through Reducers

```yaml
level: L1
check: All data changes happen in SpacetimeDB reducers (server-side logic). The client reads through subscriptions and SQL queries and never fakes data locally
scope: "**/*"
message: Data change outside a reducer.
```

In the written description and presentation, explain reducers as our server-side scripting and stored procedures, and subscriptions as our queries. Judges may expect a traditional backend.
Source: WSAP p.63 (competency 2), p.67 (Use of Queries/Procedures).

### Normalized Schema with Unique Keys

```yaml
level: L1
check: Every table has a unique primary key. Tables reference each other by id instead of copying data. No repeated data across tables
scope: "server/**"
message: Schema redundancy or missing unique key.
```

Source: WSAP p.64 (conceptual model), p.67 (Data Redundancy, Use of Unique Key Concepts).

### Keep the Diagrams Current

```yaml
level: L2
check: docs/ contains a database conceptual model (tables and relationships) and a system diagram, updated in the same commit as any schema change
scope: "docs/**"
message: Diagram is missing or out of date with the schema.
```

Source: WSAP p.64, p.67 (Conceptual Model Implementation, System Diagram Used).

### Integrate at Least One External API

```yaml
level: L2
check: The app uses at least one third-party API (for example video sessions or email notifications) for real functionality
scope: "**/*"
message: Missing external API integration (contest competency 4).
```

Reducers cannot make network calls. Use a **procedure** (`#[procedure]`, `ctx.http`), which SpacetimeDB 2.11 supports without the unstable flag. Limits from the SDK source: every outside request must finish within 500 ms, and procedures are not automatically all-or-nothing, so make the API call first and then save the result in one short transaction (never hold a transaction open while waiting on the network). Do not use inbound HTTP handlers; they are still marked unstable. Test one procedure call on the live server early; if it fails there, call the API from the browser instead.
Source: WSAP p.64 (competency 4).

### Search and Reports Exist

```yaml
level: L2
check: Users can search mentors (by field, interest, name). Admins see web-based reports built from live app data (e.g. sessions per week, flags, ratings)
scope: "**/*"
message: Missing search or admin reports. Each is scored.
```

Source: WSAP p.67 (Search Feature Usability), p.68 (Web-Based Reports, Report Accuracy).

## Code Quality

### Comment Key Logic

```yaml
level: L2
check: Every table and reducer has a short comment saying what it stores or does, and non-obvious logic is explained
scope: "server/**, client/**"
message: Undocumented code. The rubric scores Code Documentation.
```

Source: WSAP p.68 (Code Documentation).

### Handle Errors Gracefully

```yaml
level: L2
check: Reducers return clear error messages for bad input or denied access. The client shows friendly feedback and never crashes or shows a blank screen
scope: "**/*"
message: Unhandled error path.
```

Source: WSAP p.66 (Form Instructions and Feedback), p.68 (Error Handling).

### Readable Contrast

```yaml
level: L2
check: Text meets WCAG AA contrast (4.5:1 for body text, 3:1 for large text)
scope: "client/**"
message: Low text contrast. The rubric scores Contrast Between Text and Background.
```

Source: WSAP p.66.

### Fast and Cross-Browser

```yaml
level: L2
check: Images are compressed and sized for display. The site works in current Chrome, Safari, Firefox and Edge, and on a phone
scope: "client/**"
message: Performance or compatibility issue.
```

Source: WSAP p.66 (Performance Optimization, Cross-Browser/Platform Compatibility).

### Proofread All Site Text

```yaml
level: L3
check: All visible text is clear, consistent in tone, and free of spelling and grammar errors
scope: "client/**"
message: Writing errors. The rubric scores Writing Quality and Writing Accuracy.
```

Source: WSAP p.66, p.70.

## Testing

### Test Reducers Locally Before Publishing

```yaml
level: L3
check: Reducer changes are exercised against a local SpacetimeDB (spacetime start) before publishing to the live database
scope: "server/**"
message: Untested reducer change published.
```

A broken publish on or after Jan 15 can make the site unavailable during judging.

## Custom Rules

This section is for team additions that don't fit standard categories.

<!-- Add custom rules here -->
