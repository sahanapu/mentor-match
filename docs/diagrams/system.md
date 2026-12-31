# System Diagram: MentorshipMatch

How the parts of the app connect and what each connection carries. Source: `docs/prd.md` §2.

```mermaid
flowchart LR
  U([User: student, mentor,<br/>company or admin])

  subgraph Vercel
    H[Static hosting<br/>built React app]
    F[Vercel function<br/>/api/draft-request]
  end

  B[Browser app<br/>React + Vite + TypeScript<br/>CSS]

  subgraph Maincloud[SpacetimeDB Maincloud]
    R[Reducers<br/>all writes, role checks,<br/>argon2id password hashing]
    P[Procedures<br/>outside API calls,<br/>500 ms cap]
    V[Views<br/>per-user data]
    T[(Tables<br/>public and private)]
  end

  C[Claude API<br/>Anthropic]
  D[Daily.co API<br/>video rooms]
  E[Resend API<br/>email]
  G[Google and Apple<br/>sign-in]
  B2[The other person's<br/>browser]

  U -- uses --> B
  H -- serves HTML, JS, CSS over HTTPS --> B
  B -- WebSocket wss: reducer calls --> R
  V -- WebSocket wss: live updates --> B
  R -- reads and writes --> T
  T -- rows --> V
  B -- HTTPS POST: project summary,<br/>no email addresses --> F
  F -- Messages API: draft prompt --> C
  C -- draft text --> F
  F -- draft text --> B
  F -- HTTPS: count this draft,<br/>with the student's token --> R
  B -- sign-in page --> G
  G -- signed token --> B
  B <-- WebRTC: picture and sound,<br/>browser to browser --> B2
  P -- HTTPS: create backup room --> D
  P -- HTTPS: send email --> E
  P -- saves results --> T
```

## What each part does

| Part | What it does |
|---|---|
| User | A student, mentor, company or admin using the site in a web browser. |
| Static hosting (Vercel) | Serves the built React app: the HTML, JavaScript and CSS files. |
| Browser app | Every screen. It talks to the database over one live WebSocket connection, so changes show up without refreshing. |
| The other person's browser | In a video call, picture and sound go straight between the two browsers. They find each other by swapping short messages through the database. |
| Reducers | The server-side logic. Every write (sign up, send a request, book a session) goes through one, and each one checks the user's role first. Passwords are hashed here with argon2id. |
| Procedures | The only server code allowed to call outside services. Each outside call must finish within 500 ms. |
| Views | Send each user only the rows they're allowed to see, such as their own messages and requests. |
| Tables | Where all the data lives. Private tables (accounts, messages, reviews) never go straight to the browser. |
| Vercel function | Writes the AI outreach draft. It runs on Vercel rather than in a procedure because the AI call takes longer than 500 ms. It checks where the request comes from, asks the database to count the draft (signed-in students only, 10 a day) and never sends email addresses to the AI. |
| Claude API | Writes a first draft of a student's message to a mentor. The student edits it before sending. |
| Google and Apple | Optional sign-in. They give the browser a signed token, SpacetimeDB checks the signature, and our reducer links it to an account. |
| Daily.co | Creates a backup video room when a direct call can't connect. |
| Resend | Sends email notifications, such as a new request or a booking confirmation. |

Everything a person writes, saves or finishes is a row in the database. The browser only keeps the login token, the remembered email and the "less motion" setting. The fictional mentors that `npm run seed:demo` adds are normal accounts, so someone can log in as one and answer.
