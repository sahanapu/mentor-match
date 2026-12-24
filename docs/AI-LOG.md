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
| 2026-12-22 | Claude Code (Claude Opus 5.6) | Anthropic | Scaffold the project: server tables and stubs, client connection, draft function stub, deploy config; run the Phase 0 spikes | Table definitions from the PRD, stubs with no feature logic, connection and token storage code with tests, input and origin checks in `api/draft-request.ts`, setup docs, spike results in `docs/spikes.md` | _team member_ |
| 2026-12-22 | Claude Code (Claude Opus 5.6) | Anthropic | Build the UI basics from PRD sections 8 and 9: design tokens, UI components, app shell and routes (TASK-004, 005, 007) | First version of the tokens, Button, Input, Card, Modal, Badge, Toast, header, footer slot, routes, placeholder pages and tests; Mustafa reviews and finalizes | _team member_ |
| 2026-12-22 | Claude Code (Claude Opus 5.6) | Anthropic | Raise the visual quality of the UI: a design idea for the site, the home page (TASK-055), and polish for the shared components | First version of the "match the columns" home page demo (made-up mentors), logo, line-drawing component, empty state, footer, focus ring fix, tests, and matching edits to PRD section 9; Mustafa reviews and finalizes | _team member_ |
| 2026-12-22 | Claude Code (Claude Opus 5.6) | Anthropic | Give every screen Mustafa owns a starting version: layout, page states and reading data, with the actions left to write (TASK-014, 016, 017, 019, 022, 024, 027, 028, 032, 035, 037, 041, 042, 047, 048, 050, 052, 053) | First version of 22 screens and their shared pieces, search, filter and sorting code for Mentors and Externships, made-up development data, on-demand page loading, tests, and the starting notes in `docs/team/mustafa.md`. No server action is called: each one is a TODO for Mustafa, who writes them and finalizes the screens | _team member_ |

MLA citations for the entries above:

- "Find and summarize the 2026-27 BPA V04 rules" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Check SpacetimeDB outside API calls" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a product vision and PRD for MentorshipMatch" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a build roadmap for MentorshipMatch" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Write a design and UI task list for Mustafa" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Summarize my tasks and explain the BPA AI policy" prompt. Claude Code, Claude Opus 5.5, Anthropic, 20 Dec. 2026, claude.com/claude-code.
- "Scaffold the MentorshipMatch server, client and deploy setup" prompt. Claude Code, Claude Opus 5.6, Anthropic, 22 Dec. 2026, claude.com/claude-code.
- "Build the MentorshipMatch UI components and app shell" prompt. Claude Code, Claude Opus 5.6, Anthropic, 22 Dec. 2026, claude.com/claude-code.
- "Raise the visual quality of the MentorshipMatch UI and design the home page" prompt. Claude Code, Claude Opus 5.6, Anthropic, 22 Dec. 2026, claude.com/claude-code.
- "Give every MentorshipMatch screen a starting version" prompt. Claude Code, Claude Opus 5.6, Anthropic, 22 Dec. 2026, claude.com/claude-code.
