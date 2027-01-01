# MentorshipMatch database fields

The [conceptual model](database.md) describes the relationships. PK denotes a primary key and UK a unique column. Follow each table link for indexes, visibility, enums and reducer checks.

| Table | Fields |
|---|---|
| [application](../../server/src/externships.rs) | `id: u64` PK, `externship_id: u64`, `student_id: u64`, `statement: String`, `status: ApplicationStatus`, `created_at: Timestamp` |
| [audit_log](../../server/src/admin.rs) | `id: u64` PK, `admin_id: Option<u64>`, `action: String`, `target_kind: TargetKind`, `target_id: u64`, `detail: String`, `at: Timestamp` |
| [availability_slot](../../server/src/booking.rs) | `id: u64` PK, `mentor_id: u64`, `starts_at: Timestamp`, `ends_at: Timestamp`, `booked: bool` |
| [badge](../../server/src/curriculum.rs) | `id: u64` PK, `user_id: u64`, `kind: BadgeKind`, `ref_id: u64`, `label: String`, `awarded_at: Timestamp` |
| [booking](../../server/src/booking.rs) | `id: u64` PK, `request_id: u64`, `slot_id: u64`, `student_id: u64`, `mentor_id: u64`, `starts_at: Timestamp`, `ends_at: Timestamp`, `topic: String`, `mode: SessionMode`, `video_url: Option<String>`, `notes: String`, `status: BookingStatus`, `created_at: Timestamp` |
| [call_signal](../../server/src/calls.rs) | `id: u64` PK, `booking_id: u64`, `sender_id: u64`, `kind: SignalKind`, `payload: String`, `sent_at: Timestamp` |
| [cancellation](../../server/src/cancellations.rs) | `booking_id: u64` PK, `by_id: u64`, `confirmed: bool`, `at: Timestamp` |
| [chat_seen](../../server/src/chat.rs) | `id: u64` PK, `user_id: u64`, `chat_id: u64`, `seen_at: Timestamp` |
| [competition_judge](../../server/src/competitions.rs) | `id: u64` PK, `competition_id: u64`, `judge_id: u64` |
| [competition](../../server/src/competitions.rs) | `id: u64` PK, `host_id: u64`, `title: String`, `category: String`, `prompt: String`, `requirements: String`, `judging: String`, `field: String`, `prize_kind: PrizeKind`, `prize_text: String`, `spots: u8`, `deadline: Timestamp`, `status: CompetitionStatus`, `created_at: Timestamp` |
| [direct_chat](../../server/src/chat.rs) | `id: u64` PK, `student_id: u64`, `mentor_id: u64` |
| [draft_use](../../server/src/drafts.rs) | `id: u64` PK, `student_id: u64`, `at: Timestamp` |
| [email_job](../../server/src/notify.rs) | `scheduled_id: u64` PK, `scheduled_at: ScheduleAt`, `kind: EmailKind`, `ref_id: u64` |
| [email_sent](../../server/src/notify.rs) | `id: u64` PK, `sender_id: u64`, `recipient_id: u64`, `kind: EmailKind`, `at: Timestamp` |
| [entry_project](../../server/src/entries.rs) | `submission_id: u64` PK, `student_id: u64`, `title: String`, `link: String`, `summary: String`, `evidence: String`, `answers: Vec<EntryAnswer>`, `saved_at: Timestamp` |
| [externship](../../server/src/externships.rs) | `id: u64` PK, `company_id: u64`, `title: String`, `description: String`, `field: String`, `weeks: u8`, `remote: bool`, `deadline: Timestamp`, `status: ExternshipStatus`, `created_at: Timestamp` |
| [faculty_source](../../server/src/directory.rs) | `professor_id: u64` PK, `portrait: String`, `website: String` |
| [flag](../../server/src/admin.rs) | `id: u64` PK, `reporter_id: u64`, `target_kind: TargetKind`, `target_id: u64`, `author_id: Option<u64>`, `snapshot: String`, `reason: String`, `status: FlagStatus`, `resolved_by: Option<u64>`, `created_at: Timestamp` |
| [forum_post](../../server/src/forum.rs) | `id: u64` PK, `author_id: u64`, `field: String`, `title: String`, `body: String`, `created_at: Timestamp`, `listed: bool` |
| [forum_reply](../../server/src/forum.rs) | `id: u64` PK, `post_id: u64`, `author_id: u64`, `body: String`, `created_at: Timestamp` |
| [interest](../../server/src/profiles.rs) | `id: u64` PK, `key: String` UK, `name: String` |
| [login_session](../../server/src/auth.rs) | `identity: Identity` PK, `user_id: u64`, `created_at: Timestamp`, `last_seen: Timestamp` |
| [mail_decision](../../server/src/outreach.rs) | `draft_id: u64` PK, `student_id: u64`, `reason: String`, `sending: bool`, `updated: Timestamp` |
| [mentor_invite](../../server/src/directory.rs) | `code: String` PK, `user_id: u64` UK, `created_at: Timestamp`, `open: bool` |
| [mentor_logo](../../server/src/profiles.rs) | `mentor_id: u64` PK, `image: String` |
| [mentor_portfolio](../../server/src/profiles.rs) | `mentor_id: u64` PK, `mentoring_style: String`, `work_history: String`, `publications: String`, `years_experience: u8` |
| [mentor_request](../../server/src/requests.rs) | `id: u64` PK, `student_id: u64`, `mentor_id: u64`, `project_summary: String`, `note: String`, `status: RequestStatus`, `created_at: Timestamp`, `responded_at: Option<Timestamp>`, `invited: bool` |
| [mentor_settings](../../server/src/booking.rs) | `user_id: u64` PK, `accepting: bool`, `max_open_requests: u8` |
| [message](../../server/src/chat.rs) | `id: u64` PK, `request_id: u64`, `sender_id: u64`, `body: String`, `sent_at: Timestamp` |
| [outreach_draft](../../server/src/outreach.rs) | `id: u64` PK, `student_id: u64`, `professor_id: u64`, `to_email: String`, `subject: String`, `body: String`, `opened: bool`, `created_at: Timestamp` |
| [outreach_review](../../server/src/outreach.rs) | `draft_id: u64` PK, `student_id: u64`, `sent: bool` |
| [password_reset](../../server/src/recovery.rs) | `user_id: u64` PK, `code_hash: String`, `created_at: Timestamp` |
| [professor](../../server/src/outreach.rs) | `id: u64` PK, `name: String`, `org: String`, `field: String`, `topic: String`, `skills: String`, `career: String`, `bio: String`, `email: String`, `format: MeetingFormat`, `listed: bool` |
| [profile](../../server/src/profiles.rs) | `user_id: u64` PK, `display_name: String`, `headline: String`, `level: Level`, `field: String`, `org: String`, `career: String`, `format: MeetingFormat`, `photo_url: String`, `role: Role`, `avg_rating_x10: u16`, `onboarded: bool` |
| [profile_detail](../../server/src/profiles.rs) | `user_id: u64` PK, `bio: String`, `career_goals: String`, `project: String`, `bio_visibility: Visibility`, `goals_visibility: Visibility` |
| [profile_interest](../../server/src/profiles.rs) | `id: u64` PK, `user_id: u64`, `interest_id: u64`, `kind: TagKind` |
| [progress_mark](../../server/src/progress.rs) | `id: u64` PK, `user_id: u64`, `kind: MarkKind`, `key: String`, `at: Timestamp` |
| [provider_attempt](../../server/src/providers.rs) | `nonce: String` PK, `browser: Identity`, `created_at: Timestamp` |
| [provider_login](../../server/src/providers.rs) | `key: String` PK, `user_id: u64`, `provider: Provider`, `created_at: Timestamp` |
| [quiz_attempt](../../server/src/curriculum.rs) | `id: u64` PK, `module_id: u64`, `student_id: u64`, `score: u8`, `passed: bool`, `created_at: Timestamp` |
| [quiz_question](../../server/src/curriculum.rs) | `id: u64` PK, `module_id: u64`, `prompt: String`, `choices: Vec<String>`, `correct_index: u8`, `created_at: Timestamp` |
| [reply_like](../../server/src/forum.rs) | `id: u64` PK, `reply_id: u64`, `user_id: u64` |
| [resume](../../server/src/profiles.rs) | `user_id: u64` PK, `file_name: String`, `text: String`, `updated_at: Timestamp` |
| [resume_review](../../server/src/resume_reviews.rs) | `id: u64` PK, `student_id: u64`, `mentor_id: u64`, `question: String`, `file_name: String`, `resume_text: String`, `feedback: String`, `status: ResumeReviewStatus`, `created_at: Timestamp`, `answered_at: Option<Timestamp>` |
| [review](../../server/src/reviews.rs) | `id: u64` PK, `booking_id: u64`, `reviewer_id: u64`, `reviewee_id: u64`, `rating: u8`, `comment: String`, `visibility: Visibility`, `created_at: Timestamp` |
| [saved_competition](../../server/src/entries.rs) | `id: u64` PK, `user_id: u64`, `competition_id: u64` |
| [saved_filter](../../server/src/filters.rs) | `id: u64` PK, `user_id: u64`, `name: String`, `groups: Vec<FilterGroup>` |
| [saved_person](../../server/src/outreach.rs) | `id: u64` PK, `user_id: u64`, `kind: PersonKind`, `target_id: u64` |
| [student_proposal](../../server/src/booking.rs) | `booking_id: u64` PK, identifies a student-initiated proposal |
| [submission](../../server/src/competitions.rs) | `id: u64` PK, `competition_id: u64`, `student_id: u64`, `link: Option<String>`, `summary: String`, `score: Option<u8>`, `feedback: String`, `selected: bool`, `placement: Option<u8>`, `created_at: Timestamp` |
| [track](../../server/src/curriculum.rs) | `id: u64` PK, `title: String`, `field: String`, `description: String`, `created_at: Timestamp` |
| [track_module](../../server/src/curriculum.rs) | `id: u64` PK, `track_id: u64`, `position: u32`, `title: String`, `content: String`, `created_at: Timestamp`, `listed: bool` |
| [user_account](../../server/src/auth.rs) | `id: u64` PK, `email: String` UK, `password_hash: Option<String>`, `role: Role`, `status: AccountStatus`, `failed_logins: u8`, `locked_until: Option<Timestamp>`, `created_at: Timestamp` |
| [weekly_hours](../../server/src/booking.rs) | `mentor_id: u64` PK, `ranges: Vec<HoursRange>`, `duration: u16`, `weeks: u8`, `zone: String`, `slot_ids: Vec<u64>`, `revision: u64` |

For standalone meetings, booking.request_id uses the direct chat ID with the high bit set. Other bookings reference an accepted mentorship request.
