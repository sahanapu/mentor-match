# MentorshipMatch: BPA 2026-27 V04 Virtual Web Application Team

Submission due Jan 15, 2027, 11:59 p.m. ET. Feature freeze Jan 12.

## Read first
- Rules for this repo: `CONSTITUTION.md` (read the section that matches your task, not the whole file)
- Spec: `docs/prd.md` · Plan and checkboxes: `docs/product-roadmap.md` · Your task list: `docs/team/<name>.md`

## Non-negotiables
- **AI Policy Level 2.** Help by explaining, scaffolding, reviewing and debugging. The task owner writes the feature logic and must be able to explain every line to judges.
- **Log every AI assist** as a row in `docs/AI-LOG.md` (date, tool and model, what was asked, what was used, who reviewed).
- **Required topic features come first.** A missing one scores the entry zero.
- **No CMS frameworks and no downloaded code for a major component.** Cite every library, font, API and image in `docs/WORKS-CITED.md`.
- **Commit under your own GitHub account.** One branch per task (`task-0NN/short-name`), pull request, teammate review.
- **Never commit secrets** or the BPA guideline PDFs.

## Stack
SpacetimeDB Rust module in `server/` (reducers for writes, procedures for outside APIs with a 500 ms cap, views for per-user data). React + Vite + TypeScript + Tailwind in `client/`. One Vercel function in `api/` for the AI draft.
