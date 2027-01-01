# Mentor Match

Mentor Match pairs mentees with mentors.

## Stack

Built on [SpacetimeDB](https://spacetimedb.com). The database and the server logic live in one module: data sits in tables, reducers change it, and every connected client gets updates pushed to it live. There is no separate backend.

## Status

A full working draft is on `main`: accounts, matching, requests, booking, video calls, chat, competitions, externships, discussions and the admin pages. AI wrote most of its code. Before the team submits it, Sriyan (server) and Mustafa (client) still have to review it, rewrite the feature logic and be able to explain it. `docs/AI-LOG.md` has the details, and `docs/product-roadmap.md` has the plan.

## Getting started

You need Node 24, [rustup](https://rustup.rs) and SpacetimeDB CLI 2.14.1. The right Rust version installs itself.

```sh
curl -sSf https://install.spacetimedb.com | sh
spacetime version install 2.14.1 && spacetime version use 2.14.1
```

Run a local server in its own terminal:

```sh
spacetime start
```

Publish the module to it:

```sh
cd server
spacetime publish -y -s http://127.0.0.1:3000 mentormatch-dev
```

If that fails with `InvalidSignature`, your login belongs to another server. Run `spacetime login --server-issued-login http://127.0.0.1:3000`. This replaces your saved login.

Run the client in another terminal:

```sh
cd client
cp .env.example .env.local
npm install
npm run dev
```

You should see the campus with a "Join MentorshipMatch" card. To fill your local database with sample people, competitions, externships and a workshop, run `npm run seed` in `client/`. It only works on a local server, on a database where `admin@atria.test` is the reserved admin (see "Server settings"). It prints the password every sample account uses.

`npm run seed:demo` adds 20 fictional mentors, 7 challenges and 10 forum discussions. They are normal accounts and rows, always labeled as fictional, so you can log in as `nina@atria.test` and answer a student's message. For a database that isn't on your computer, set `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD` and a private `SEED_DEMO_PASSWORD` in your shell first, along with `VITE_STDB_HOST` and `VITE_STDB_DB`.

After changing a table, or the arguments of a reducer, view or procedure, run `npm run gen` in `client/` and commit the result.

### Checks

Run these before you open a pull request:

```sh
cd server && cargo fmt --check && cargo clippy --target wasm32-unknown-unknown -- -D warnings && cargo test
cd client && npm test && npm run build
cd api && npm install && npm run typecheck
```

### Server settings

Set these in your shell when you publish. Never commit them. Publishing again without them keeps the old values.

| Name | What it does |
|---|---|
| `ADMIN_EMAIL` | Reserved admin email |
| `ADMIN_SETUP_HASH` | Optional server-only Argon2id PHC hash of the initial admin password |
| `GOOGLE_CLIENT_ID` | "Continue with Google". Use the same value for `VITE_GOOGLE_CLIENT_ID` in the client |
| `APPLE_CLIENT_ID` | "Continue with Apple". Use the same value for `VITE_APPLE_CLIENT_ID` in the client |
| `DAILY_API_KEY` | Backup video rooms, for when a direct call can't connect |
| `RESEND_API_KEY` | Email notifications and password reset emails |
| `MAIL_FROM` | The sender of those emails, such as `MentorshipMatch <hello@example.com>`. Its domain must be verified in Resend. Without it, Resend only delivers to the owner of the key |
| `SITE_URL` | The address of the site, such as `https://example.com`. Used for the link in password reset emails |
| `CODE_SECRET` | Secret. At least 32 random characters, such as the output of `openssl rand -hex 32`. Password reset emails need it, because SpacetimeDB's random numbers start from the clock and could be guessed |

Configure `ADMIN_EMAIL` before opening registration. Use a verified provider at that address or set `ADMIN_SETUP_HASH` and register with the corresponding strong password. Generate the hash locally with the Argon2 CLI using `printf %s "$PASSWORD" | argon2 "$(openssl rand -hex 16)" -id -e` with PASSWORD populated privately. Remove the setup hash after registration. Existing accounts retain their roles.

### Google and Apple sign-in

Both buttons stay hidden until their client ids are set. The ids are public, and there is no secret to store.

**Google:** in the Google Cloud console, open Google Auth Platform, fill in the app's name and contact email, and create a client of type "Web application". Add these authorized redirect URIs: `http://localhost:5173/auth/callback` and `https://<your site>/auth/callback`. On the Branding page, use `https://<your site>/` as the home page and `https://<your site>/privacy` as the privacy policy. Then publish the app so anyone can sign in, not only test users.

**Apple:** needs a paid Apple Developer account and the live site, because Apple doesn't allow `localhost`. Create a Services ID with "Sign in with Apple" turned on, add the site's domain, and use `https://<your site>/auth/callback` as the return URL. The Services ID is the client id.

### Vercel settings

| Name | What it does |
|---|---|
| `VITE_STDB_HOST`, `VITE_STDB_DB` | Which SpacetimeDB database the site and the AI draft use |
| `VITE_GOOGLE_CLIENT_ID`, `VITE_APPLE_CLIENT_ID` | Show the Google and Apple buttons |
| `VITE_REQUEST_DRAFTS` | Set it to `on` where `ANTHROPIC_API_KEY` is set. It shows the "Draft it with AI" button |
| `VITE_BPA_CHAPTER`, `VITE_BPA_TEAM`, `VITE_BPA_SCHOOL`, `VITE_BPA_CITY`, `VITE_BPA_STATE` | The credits BPA requires on the live site. The About page says "Missing" for each one that isn't set |
| `ANTHROPIC_API_KEY` | Secret. AI drafts of a request note |
| `ALLOWED_ORIGIN` | The site's address, such as `https://example.org`. Only pages from there can ask for a draft |

### Security headers

`vercel.json` tells browsers which servers the site may talk to. If the database moves away from `maincloud.spacetimedb.com`, change the address there too, or the site can't connect. `'unsafe-eval'` has to stay, because the SpacetimeDB library builds small functions from our table names.

## Team

- [@sahanapu](https://github.com/sahanapu)
- [@12345mustafa54321](https://github.com/12345mustafa54321)
- [@Sribb](https://github.com/Sribb)
