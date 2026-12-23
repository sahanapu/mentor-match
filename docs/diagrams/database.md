# Database Diagram (Conceptual Model): MentorshipMatch

Every table, its key fields, and how tables relate. Source: `docs/prd.md` §3.
Update this file in the same pull request as any schema change.

PK = primary key (unique id for each row). FK = foreign key (points to another table's id). UK = unique.
Every user (student, mentor, company, admin) is one row in `USER_ACCOUNT`; the `role` field says which.

```mermaid
erDiagram
  %% Accounts and profiles
  USER_ACCOUNT ||--o{ LOGIN_SESSION : "signs in with"
  USER_ACCOUNT ||--|| PROFILE : "has"
  USER_ACCOUNT ||--|| PROFILE_DETAIL : "has"
  USER_ACCOUNT ||--o| MENTOR_SETTINGS : "mentor has"
  PROFILE ||--o{ PROFILE_INTEREST : "lists"
  INTEREST ||--o{ PROFILE_INTEREST : "appears in"
  USER_ACCOUNT ||--o{ AVAILABILITY_SLOT : "mentor offers"

  %% Matching, requests and sessions
  USER_ACCOUNT ||--o{ MENTOR_REQUEST : "student sends"
  USER_ACCOUNT ||--o{ MENTOR_REQUEST : "mentor receives"
  USER_ACCOUNT ||--o{ OUTREACH_DRAFT : "student drafts"
  MENTOR_REQUEST ||--o{ MESSAGE : "has thread"
  USER_ACCOUNT ||--o{ MESSAGE : "sends"
  MENTOR_REQUEST ||--o{ BOOKING : "leads to"
  AVAILABILITY_SLOT ||--o| BOOKING : "booked as"
  BOOKING ||--o{ REVIEW : "reviewed in (max 2)"
  USER_ACCOUNT ||--o{ REVIEW : "receives"

  %% Safety and admin
  USER_ACCOUNT ||--o{ FLAG : "reports"
  USER_ACCOUNT ||--o{ AUDIT_LOG : "admin acts"

  %% Proof of skill
  USER_ACCOUNT ||--o{ COMPETITION : "hosts"
  COMPETITION ||--o{ SUBMISSION : "receives"
  USER_ACCOUNT ||--o{ SUBMISSION : "student enters"
  USER_ACCOUNT ||--o{ EXTERNSHIP : "company posts"
  EXTERNSHIP ||--o{ APPLICATION : "receives"
  USER_ACCOUNT ||--o{ APPLICATION : "student applies"
  TRACK ||--o{ TRACK_MODULE : "contains"
  TRACK_MODULE ||--o{ QUIZ_QUESTION : "tests with"
  TRACK_MODULE ||--o{ QUIZ_ATTEMPT : "attempted in"
  USER_ACCOUNT ||--o{ QUIZ_ATTEMPT : "student takes"
  USER_ACCOUNT ||--o{ BADGE : "earns"

  USER_ACCOUNT {
    u64 id PK
    string email UK
    string password_hash "argon2id"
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
  PROFILE {
    u64 user_id PK, FK
    string display_name
    string headline
    enum level "HighSchool, College, Professional"
    string field
    string org
    enum role
    u16 avg_rating_x10
  }
  PROFILE_DETAIL {
    u64 user_id PK, FK
    string bio
    string career_goals
    enum bio_visibility "Public, Private"
    enum goals_visibility "Public, Private"
  }
  INTEREST {
    u64 id PK
    string name UK
  }
  PROFILE_INTEREST {
    u64 id PK
    u64 user_id FK
    u64 interest_id FK
  }
  MENTOR_SETTINGS {
    u64 user_id PK, FK
    bool accepting
    u8 max_open_requests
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
    enum status "Pending, Accepted, Declined, Withdrawn"
    timestamp responded_at "optional"
    timestamp created_at
  }
  OUTREACH_DRAFT {
    u64 id PK
    u64 student_id FK
    u64 mentor_id FK
    string project_summary
    string draft_text
    bool sent
    timestamp created_at
  }
  BOOKING {
    u64 id PK
    u64 request_id FK
    u64 slot_id FK, UK
    u64 student_id FK
    u64 mentor_id FK
    enum mode "Video, Chat"
    string video_url "optional"
    enum status "Scheduled, Completed, Cancelled"
    timestamp created_at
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
  FLAG {
    u64 id PK
    u64 reporter_id FK
    enum target_kind "User, Message, Review, Submission, Competition, Externship"
    u64 target_id
    string reason
    enum status "Open, Resolved, Dismissed"
    u64 resolved_by FK "optional, admin"
    timestamp created_at
  }
  AUDIT_LOG {
    u64 id PK
    u64 admin_id FK
    string action
    enum target_kind
    u64 target_id
    string detail
    timestamp at
  }
  COMPETITION {
    u64 id PK
    u64 host_id FK
    string title
    string prompt
    string field
    enum prize_kind "Internship, LabSpot, Other"
    string prize_text
    timestamp deadline
    enum status "Open, Judging, Closed"
    timestamp created_at
  }
  SUBMISSION {
    u64 id PK
    u64 competition_id FK
    u64 student_id FK
    string link
    string summary
    u16 score "optional"
    u8 placement "optional"
    timestamp created_at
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
    u16 position
    string title
    string content_md
    timestamp created_at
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
    u8 score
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
  APP_SECRET {
    string key PK
    string value "API keys, private"
  }
```

## Notes

- **One account table for everyone.** Students, mentors, companies and admins are all rows in `USER_ACCOUNT`, told apart by `role`. That's why most lines start at `USER_ACCOUNT`.
- **Public vs private.** The safe-to-show fields are in `PROFILE` (public). The bio and career goals are in `PROFILE_DETAIL` (private), and a view only shows them when the owner set them to Public.
- **No repeated data.** Interests are stored once in `INTEREST`. `PROFILE_INTEREST` links profiles to interests (many to many), so the same interest name is never copied into many rows.
- **One booking per slot.** `BOOKING.slot_id` is unique, so two students can't book the same time.
- **Two reviews per booking at most.** The student and the mentor can each review once. The reducer enforces this with the booking_id + reviewer_id pair.
- **Polymorphic ids.** `FLAG.target_id`, `AUDIT_LOG.target_id` and `BADGE.ref_id` point to different tables depending on `target_kind` or `kind`, so they don't have one fixed line on the diagram.
- **Quiz answers stay on the server.** `QUIZ_QUESTION.correct_index` is in a private table and scoring happens in a reducer, so the browser never sees the answer.
- **`APP_SECRET`** holds the Daily.co and Resend API keys. Procedures can't read environment variables, so the keys live in a private table. It has no relationships.
- **Nothing is deleted.** Deleting an account sets `status` to Suspended, so the rows stay for the audit trail.
