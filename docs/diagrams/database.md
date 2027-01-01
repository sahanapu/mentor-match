# Database Diagram (Conceptual Model): MentorshipMatch

Every table, its key fields, and how tables relate. See the [field inventory](schema.md) for Rust types, keys and source links.
Update this file in the same pull request as any schema change.

PK = primary key (unique id for each row). FK = foreign key (points to another table's id). UK = unique.
Every user (student, mentor, company, admin) is one row in `USER_ACCOUNT`; the `role` field says which.

```mermaid
erDiagram
  USER_ACCOUNT ||--o| MENTOR_LOGO : "uploads company logo"
  USER_ACCOUNT ||--o| MENTOR_PORTFOLIO : "describes experience"
  PROFESSOR ||--o| FACULTY_SOURCE : "has portrait and website"
  OUTREACH_DRAFT ||--o| OUTREACH_REVIEW : "review status"
  OUTREACH_DRAFT ||--o| MAIL_DECISION : "delivery status"
  USER_ACCOUNT ||--o{ OUTREACH_REVIEW : "requests review"
  USER_ACCOUNT ||--o{ MAIL_DECISION : "receives decision"
  %% Accounts and profiles
  USER_ACCOUNT ||--o{ LOGIN_SESSION : "signs in with"
  USER_ACCOUNT ||--o{ PROVIDER_LOGIN : "links Google or Apple"
  USER_ACCOUNT ||--o| MENTOR_INVITE : "imported mentor gets"
  USER_ACCOUNT ||--o| PASSWORD_RESET : "forgot password gets"
  USER_ACCOUNT ||--|| PROFILE : "has"
  USER_ACCOUNT ||--|| PROFILE_DETAIL : "has"
  USER_ACCOUNT ||--o| RESUME : "student uploads"
  USER_ACCOUNT ||--o| MENTOR_SETTINGS : "mentor has"
  PROFILE ||--o{ PROFILE_INTEREST : "lists"
  INTEREST ||--o{ PROFILE_INTEREST : "appears in"
  USER_ACCOUNT ||--o| WEEKLY_HOURS : "sets"
  USER_ACCOUNT ||--o{ AVAILABILITY_SLOT : "mentor offers"

  %% Matching, requests and sessions
  USER_ACCOUNT ||--o{ MENTOR_REQUEST : "student sends"
  USER_ACCOUNT ||--o{ MENTOR_REQUEST : "mentor receives"
  USER_ACCOUNT ||--o{ DRAFT_USE : "student uses AI drafts"
  MENTOR_REQUEST |o--o{ MESSAGE : "has mentorship thread"
  DIRECT_CHAT |o--o{ MESSAGE : "has direct thread"
  USER_ACCOUNT ||--o{ DIRECT_CHAT : "student"
  USER_ACCOUNT ||--o{ DIRECT_CHAT : "mentor"
  USER_ACCOUNT ||--o{ COMPETITION_JUDGE : "judges"
  COMPETITION ||--o{ COMPETITION_JUDGE : "assigns"
  USER_ACCOUNT ||--o{ MESSAGE : "sends"
  MENTOR_REQUEST |o--o{ BOOKING : "mentorship session"
  DIRECT_CHAT |o--o{ BOOKING : "standalone session"
  BOOKING ||--o| STUDENT_PROPOSAL : "requested by student"
  BOOKING ||--o| CANCELLATION : "called off in"
  USER_ACCOUNT ||--o{ CANCELLATION : "calls off"
  USER_ACCOUNT ||--o{ RESUME_REVIEW : "student asks for"
  USER_ACCOUNT ||--o{ RESUME_REVIEW : "mentor writes"
  AVAILABILITY_SLOT ||--o{ BOOKING : "booked as (one active)"
  BOOKING ||--o{ CALL_SIGNAL : "connects a call with"
  BOOKING ||--o{ REVIEW : "reviewed in (max 2)"
  USER_ACCOUNT ||--o{ REVIEW : "receives"

  %% Outreach Hub
  USER_ACCOUNT ||--o{ SAVED_PERSON : "bookmarks"
  USER_ACCOUNT ||--o{ OUTREACH_DRAFT : "student writes"
  PROFESSOR ||--o{ OUTREACH_DRAFT : "addressed in"
  USER_ACCOUNT ||--o{ FORUM_POST : "writes"
  FORUM_POST ||--o{ FORUM_REPLY : "gets"
  USER_ACCOUNT ||--o{ FORUM_REPLY : "writes"
  FORUM_REPLY ||--o{ REPLY_LIKE : "gets"
  USER_ACCOUNT ||--o{ REPLY_LIKE : "gives"

  %% What a person read, finished or kept
  USER_ACCOUNT ||--o{ CHAT_SEEN : "last read"
  USER_ACCOUNT ||--o{ PROGRESS_MARK : "finishes"
  USER_ACCOUNT ||--o{ SAVED_FILTER : "names"
  USER_ACCOUNT ||--o{ SAVED_COMPETITION : "bookmarks"
  COMPETITION ||--o{ SAVED_COMPETITION : "bookmarked in"

  %% Safety and admin
  USER_ACCOUNT ||--o{ FLAG : "reports"
  USER_ACCOUNT ||--o{ EMAIL_SENT : "causes"
  USER_ACCOUNT ||--o{ AUDIT_LOG : "admin acts"

  %% Proof of skill
  USER_ACCOUNT ||--o{ COMPETITION : "hosts"
  COMPETITION ||--o{ SUBMISSION : "receives"
  USER_ACCOUNT ||--o{ SUBMISSION : "student enters"
  SUBMISSION ||--o| ENTRY_PROJECT : "written as"
  USER_ACCOUNT ||--o{ EXTERNSHIP : "company posts"
  EXTERNSHIP ||--o{ APPLICATION : "receives"
  USER_ACCOUNT ||--o{ APPLICATION : "student applies"
  TRACK ||--o{ TRACK_MODULE : "contains"
  TRACK_MODULE ||--o{ QUIZ_QUESTION : "tests with"
  TRACK_MODULE ||--o{ QUIZ_ATTEMPT : "attempted in"
  USER_ACCOUNT ||--o{ QUIZ_ATTEMPT : "student takes"
  USER_ACCOUNT ||--o{ BADGE : "earns"

  OUTREACH_REVIEW {
    u64 draft_id PK, FK
    u64 student_id FK
    bool sent
  }
  MAIL_DECISION {
    u64 draft_id PK, FK
    u64 student_id FK
    String reason
    bool sending
    Timestamp updated
  }
  MENTOR_LOGO {
    u64 mentor_id PK, FK
    string image
  }
  MENTOR_PORTFOLIO {
    u64 mentor_id PK, FK
    String mentoring_style
    String work_history
    String publications
    u8 years_experience
  }
  FACULTY_SOURCE {
    u64 professor_id PK, FK
    String portrait
    String website
  }
  USER_ACCOUNT {
    u64 id PK
    string email UK
    string password_hash "argon2id, empty for Google, Apple and invited accounts"
    enum role "Student, Mentor, Company, Admin"
    enum status "Active, Suspended"
    u8 failed_logins
    timestamp locked_until "optional"
    timestamp created_at
  }
  LOGIN_SESSION {
    identity identity PK
    u64 user_id FK
    timestamp created_at
    timestamp last_seen
  }
  PROVIDER_LOGIN {
    string key PK "provider and its id for the person"
    u64 user_id FK
    enum provider "Google, Apple"
    timestamp created_at
  }
  PROVIDER_ATTEMPT {
    string nonce PK "one-time code"
    identity browser "who started the sign-in"
    timestamp created_at
  }
  MENTOR_INVITE {
    string code PK "the secret in the invite link"
    u64 user_id FK, UK
    timestamp created_at
    bool open "false once used"
  }
  PASSWORD_RESET {
    u64 user_id PK, FK
    string code_hash "argon2id, the code itself is only in the link"
    timestamp created_at "works for one hour"
  }
  PROFILE {
    u64 user_id PK, FK
    string display_name
    string headline
    enum level "HighSchool, College, Professional"
    string field
    string org
    string career
    enum format "Remote, Hybrid, InPerson"
    string photo_url
    enum role "Student, Mentor, Company, Admin"
    u16 avg_rating_x10
    bool onboarded
  }
  PROFILE_DETAIL {
    u64 user_id PK, FK
    string bio
    string career_goals
    string project
    enum bio_visibility "Public, Private"
    enum goals_visibility "Public, Private"
  }
  RESUME {
    u64 user_id PK, FK
    string file_name
    string text "only the owner and the match scores read it"
    timestamp updated_at
  }
  INTEREST {
    u64 id PK
    string key UK "the name in lowercase"
    string name "as first written"
  }
  PROFILE_INTEREST {
    u64 id PK
    u64 user_id FK
    u64 interest_id FK
    enum kind "Interest, Skill"
  }
  MENTOR_SETTINGS {
    u64 user_id PK, FK
    bool accepting
    u8 max_open_requests
  }
  WEEKLY_HOURS {
    u64 mentor_id PK, FK
    HoursRange[] ranges
    u16 duration
    u8 weeks
    string zone
    u64[] slot_ids
    u64 revision
  }
  AVAILABILITY_SLOT {
    u64 id PK
    u64 mentor_id FK
    timestamp starts_at
    timestamp ends_at
    bool booked
  }
  MENTOR_REQUEST {
    u64 id PK
    u64 student_id FK
    u64 mentor_id FK
    string project_summary
    string note
    enum status "Pending, Accepted, Declined, Withdrawn, Invited, Ended"
    timestamp created_at
    timestamp responded_at "optional"
    bool invited "the mentor started it"
  }
  DRAFT_USE {
    u64 id PK
    u64 student_id FK
    timestamp at
  }
  STUDENT_PROPOSAL {
    u64 booking_id PK, FK
  }
  CANCELLATION {
    u64 booking_id PK, FK
    u64 by_id FK
    bool confirmed "false when a suggested time was turned down"
    timestamp at
  }
  RESUME_REVIEW {
    u64 id PK
    u64 student_id FK
    u64 mentor_id FK
    string question "10 to 500 chars"
    string file_name
    string resume_text "erased once answered or declined"
    string feedback "max 4000 chars"
    enum status "Waiting, Answered, Declined"
    timestamp created_at
    timestamp answered_at "optional"
  }
  BOOKING {
    u64 id PK
    u64 request_id FK
    u64 slot_id FK
    u64 student_id FK
    u64 mentor_id FK
    timestamp starts_at
    timestamp ends_at
    string topic
    enum mode "Video, Chat"
    string video_url "optional"
    string notes
    enum status "Scheduled, Completed, Cancelled, Proposed"
    timestamp created_at
  }
  CALL_SIGNAL {
    u64 id PK
    u64 booking_id FK
    u64 sender_id FK
    enum kind "Join, Offer, Answer, Ice"
    string payload "JSON for WebRTC"
    timestamp sent_at
  }
  DIRECT_CHAT {
    u64 id PK
    u64 student_id FK
    u64 mentor_id FK
  }
  COMPETITION_JUDGE {
    u64 id PK
    u64 competition_id FK
    u64 judge_id FK
  }
  MESSAGE {
    u64 id PK
    u64 request_id FK
    u64 sender_id FK
    string body "max 2000 chars"
    timestamp sent_at
  }
  REVIEW {
    u64 id PK
    u64 booking_id FK "unique with reviewer_id"
    u64 reviewer_id FK
    u64 reviewee_id FK
    u8 rating "1 to 5"
    string comment
    enum visibility "Public, Private"
    timestamp created_at
  }
  PROFESSOR {
    u64 id PK
    string name
    string org
    string field
    string topic
    string skills
    string career
    string bio
    string email
    enum format "Remote, Hybrid, InPerson"
    bool listed "false hides it"
  }
  SAVED_PERSON {
    u64 id PK
    u64 user_id FK
    enum kind "Mentor, Professor"
    u64 target_id
  }
  OUTREACH_DRAFT {
    u64 id PK
    u64 student_id FK
    u64 professor_id FK
    string to_email
    string subject
    string body
    bool opened
    timestamp created_at
  }
  FORUM_POST {
    u64 id PK
    u64 author_id FK
    string field
    string title
    string body
    timestamp created_at
    bool listed "false hides it"
  }
  FORUM_REPLY {
    u64 id PK
    u64 post_id FK
    u64 author_id FK
    string body
    timestamp created_at
  }
  COMPETITION {
    u64 id PK
    u64 host_id FK
    string title
    string category
    string prompt
    string requirements
    string judging
    string field
    enum prize_kind "Internship, LabSpot, Other, Mentorship"
    string prize_text
    u8 spots
    timestamp deadline
    enum status "Open, Closed"
    timestamp created_at
  }
  SUBMISSION {
    u64 id PK
    u64 competition_id FK
    u64 student_id FK
    string link "empty until submitted"
    string summary
    u8 score "optional"
    string feedback
    bool selected "invited to mentorship"
    u8 placement "optional"
    timestamp created_at
  }
  ENTRY_PROJECT {
    u64 submission_id PK
    u64 student_id FK
    string title
    string link
    string summary
    string evidence "second link, optional"
    list answers "question and answer pairs"
    timestamp saved_at
  }
  SAVED_COMPETITION {
    u64 id PK
    u64 user_id FK
    u64 competition_id FK
  }
  SAVED_FILTER {
    u64 id PK
    u64 user_id FK
    string name
    list groups "filter and picks"
  }
  PROGRESS_MARK {
    u64 id PK
    u64 user_id FK
    enum kind "Objective, AlertRead"
    string key
    timestamp at
  }
  CHAT_SEEN {
    u64 id PK
    u64 user_id FK
    u64 chat_id "same as MESSAGE.request_id"
    timestamp seen_at
  }
  REPLY_LIKE {
    u64 id PK
    u64 reply_id FK
    u64 user_id FK
  }
  EXTERNSHIP {
    u64 id PK
    u64 company_id FK
    string title
    string description
    string field
    u8 weeks
    bool remote
    timestamp deadline
    enum status "Open, Closed"
    timestamp created_at
  }
  APPLICATION {
    u64 id PK
    u64 externship_id FK
    u64 student_id FK
    string statement
    enum status "Submitted, Accepted, Declined"
    timestamp created_at
  }
  TRACK {
    u64 id PK
    string title
    string field
    string description
    timestamp created_at
  }
  TRACK_MODULE {
    u64 id PK
    u64 track_id FK
    u32 position
    string title
    string content
    timestamp created_at
    bool listed "false hides it"
  }
  QUIZ_QUESTION {
    u64 id PK
    u64 module_id FK
    string prompt
    string_list choices
    u8 correct_index "never sent to browsers"
    timestamp created_at
  }
  QUIZ_ATTEMPT {
    u64 id PK
    u64 module_id FK
    u64 student_id FK
    u8 score "percent"
    bool passed
    timestamp created_at
  }
  BADGE {
    u64 id PK
    u64 user_id FK
    enum kind "TrackComplete, CompetitionPlacement"
    u64 ref_id "track or competition id"
    string label
    timestamp awarded_at
  }
  FLAG {
    u64 id PK
    u64 reporter_id FK
    enum target_kind "User, Message, Review, Submission, Competition, Externship, Flag, Track, Post, Reply, Professor, Lesson, Question, ResumeReview"
    u64 target_id
    u64 author_id FK "optional, who wrote it"
    string snapshot "what the reported thing said"
    string reason
    enum status "Open, Resolved, Dismissed"
    u64 resolved_by FK "optional, admin"
    timestamp created_at
  }
  AUDIT_LOG {
    u64 id PK
    u64 admin_id FK "empty for automatic changes"
    string action
    enum target_kind "User, Message, Review, Submission, Competition, Externship, Flag, Track, Post, Reply, Professor, Lesson, Question, ResumeReview"
    u64 target_id
    string detail
    timestamp at
  }
  EMAIL_JOB {
    u64 scheduled_id PK
    schedule scheduled_at
    enum kind "RequestSent, RequestAccepted, BookingMade, PasswordReset, MeetingAsked, MeetingOff, RemindStudent, RemindMentor, ResumeAsked, ResumeAnswered"
    u64 ref_id
  }
  EMAIL_SENT {
    u64 id PK
    u64 sender_id FK
    u64 recipient_id FK
    enum kind
    timestamp at
  }
```

## Notes

- Direct chats use the high bit of MESSAGE.request_id to distinguish a direct chat ID from a mentorship request ID. The server checks both participants.
- Assigned mentors share a competition evaluation with the host. The host manages assignments, invitations and closing.

- **One account table for everyone.** Students, mentors, companies and admins are all rows in `USER_ACCOUNT`, told apart by `role`. That's why most lines start at `USER_ACCOUNT`.
- **Public vs private.** Browsers can read a table directly only when it is marked public in the Rust code. Everything about a person is private and goes through views. The `profiles` view shows the safe fields to signed-in members. Bio and career goals are in `PROFILE_DETAIL`, and a view shows them only when the owner made them Public, or to a mentor the student is asking or working with. Nobody else can read a `RESUME`.
- **No repeated data.** Interests are stored once in `INTEREST`. `PROFILE_INTEREST` links profiles to interests (many to many), so the same interest name is never copied into many rows.
- **One active booking per slot.** The reducer refuses a slot that is already taken, so two students can't book the same time. A cancelled booking frees the slot, so one slot can have several bookings over time. A booking copies the start and end time, because the slot may be removed later.
- **Imported mentors.** An admin adds a list of mentors. Each gets an account without a password and a row in `MENTOR_INVITE`. They stay hidden from students until they open their link and finish their profile.
- **Forgotten passwords.** `PASSWORD_RESET` holds one unused reset link per person. Only a hash of its code is saved, so someone who could read the table still couldn't use it. The row is deleted once it's used or the password changes.
- **Ended mentorships.** Ending one keeps the request, messages and notes, and sets `status` to Ended. Sessions that haven't started are cancelled in the same step. Asking again makes a new `MENTOR_REQUEST` row.
- **Google and Apple.** `PROVIDER_LOGIN` links their account to ours. `PROVIDER_ATTEMPT` remembers which browser started a sign-in, and has no other relationships.
- **Professors aren't users.** `PROFESSOR` is a contact list that admins add. `SAVED_PERSON.target_id` points to a mentor or a professor, depending on `kind`.
- **Résumé reviews.** `RESUME_REVIEW` copies the résumé at the moment the student asks, so the mentor reads what was sent and nobody else can. The copy is erased when the mentor answers or declines, and the whole row goes when the student takes the request back.
- **Who called it off.** `CANCELLATION` has at most one row per booking. It says who cancelled, so the other person gets an alert and the one who cancelled doesn't.
- **Calls.** `CALL_SIGNAL` holds the short messages two browsers use to find each other. The picture and sound never go through the database.
- **Two reviews per booking at most.** The student and the mentor can each review once. The reducer enforces this with the booking_id + reviewer_id pair.
- **Polymorphic ids.** `FLAG.target_id`, `AUDIT_LOG.target_id` and `BADGE.ref_id` point to different tables depending on `target_kind` or `kind`, so they don't have one fixed line on the diagram.
- **Unfinished projects.** `ENTRY_PROJECT` saves while the student types, so they can continue on another device. The `entry_projects` view shows it to the host and judges only after the student hands it in.
- **Quiz answers stay on the server.** `QUIZ_QUESTION.correct_index` is in a private table and scoring happens in a reducer, so the browser never sees the answer.
- **`EMAIL_JOB`** is a queue. The database runs `notify_email` for each row, right away or at a set time. Session reminders wait there until an hour before the start, and check that the session is still on before they send. It has no fixed relationships. The Daily.co and Resend keys are module settings, not rows. `EMAIL_SENT` remembers for a day who caused an email to whom, so nobody can flood someone's inbox.
- **Suspending or deleting.** Suspending someone keeps their rows, but ends their mentorships, sessions and open listings. Deleting an account removes its rows and everything that depends on them. The audit log keeps a line about it.
