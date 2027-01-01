# MentorshipMatch · V04 readiness review

Based on the supplied MentorshipMatch rubric. This is an implementation review. Eligibility, the current rules and judging scores remain unverified.

## Demonstration and evidence

Use separate registered student and mentor accounts. The fictional mentors are real accounts too, labeled "Fictional profile", so log in as one to answer. To prove persistence, open the student account in a second browser after a change.

| Area | What to demonstrate | Evidence and limits |
|---|---|---|
| Accounts and profiles | Register, sign back in, edit goals, interests and biography. Compare public and private fields from a third account. | Server account, profile and visibility logic. Mentors sign into a dedicated overview, profile, availability editor, meetings, inbox and forum. |
| Discovery | Search by field, compare recommendations and request a mentor. Accept from the second account. | Matching tests cover changes to preferences. Every match score comes from words both people share, and the page lists them. |
| Meetings | Request a free slot independently of mentorship, approve from the mentor account, try a conflicting booking, send a message and complete the session. Reopen Meetings and submit a review. | Booking, cancellation and review tests. Cancelling tells the other person and says who did it. A missed review stays under Meetings until submitted. Test cameras and networks on judging devices. |
| Community | Send a direct message from a live mentor profile, reply from a separate mentor account, search the inbox, ask a mentor to review a résumé, answer it as the mentor and report a post. | Direct messages and forum replies use database records. A résumé request goes to one mentor's "Résumé reviews" page, and the mentor's copy is erased once they answer (server/src/tests/resumes.rs). Check forum categories against desired industries. |
| Competitions | Publish a challenge, preview the prizes, register and submit as a student, then evaluate and close as a host. | Closing assigns placement badges from scores. Mentorship invitations are sent separately by the host. |
| Safety | Try a blocked phrase in a message, reply or profile and correct it. | Shared list in server/assets/moderation.json. Rust reducers validate submitted text independently of browser checks. Search queries, passwords, URLs, credentials and binary uploads are outside the general text filter. No retrospective cleanup. Human reporting remains necessary. |
| Administration | Use /admin with an authorized account. Add, edit, suspend and delete a disposable test account. Resolve a flag and inspect audit entries. Compare weekly counts before and after a known event. | See server/src/tests/admin.rs and client/src/admin. Configure the reserved email and bootstrap method in README before publishing. Confirm existing admin ownership separately. |
| Database | Trace a student through a request, slot, booking, message and review. Explain primary keys, indexes, link tables and booking snapshots. | [Relationships](diagrams/database.md), [54 tables](diagrams/schema.md), [system](diagrams/system.md). Relationship enforcement includes reducer logic. |
| Security and integrations | Demonstrate logout, a blocked unauthorized action and password reset using a test mailbox. | Argon2id password hashing. Hosting encryption at rest, TLS, token persistence with storage disabled, provider login, email delivery, AI drafts and backup video require deployment checks. |

## Before judging

- Publish the updated database module, API and frontend together. Verify the public URL from a signed-out device. Test mobile, Safari, Firefox and Chromium, keyboard controls, contrast, form errors and slow loading. Vite reports large bundles.
- Set public client build variables VITE_BPA_CHAPTER, VITE_BPA_TEAM (all member names), VITE_BPA_SCHOOL, VITE_BPA_CITY and VITE_BPA_STATE. Check About after rebuilding.
- Review every external portrait, logo, data source, dependency and AI contribution. Document permissions, obtain required releases and replace material without clearance. Confirm current rules with the advisor, including framework eligibility and citation requirements.
- Complete [Works Cited](WORKS-CITED.md), [AI log](AI-LOG.md), team roles and dated development history. Record actual team decisions and test results.
- Confirm registration, IDs and upload instructions. Prepare the public link, written description, source archive without secrets, schema, citations and signed forms. Check the combined PDF and source packaging against the current instructions. Rehearse the demo and questions with the team.
