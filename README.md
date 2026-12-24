# Mentor Match

Mentor Match pairs mentees with mentors.

## Stack

Built on [SpacetimeDB](https://spacetimedb.com). The database and the server logic live in one module: data sits in tables, reducers change it, and every connected client gets updates pushed to it live. There is no separate backend.

## Status

The frame is in place: every table, and a stub for every reducer, view and procedure. Stubs refuse all calls until their owner writes the logic. See `docs/product-roadmap.md`.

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

The page should say "Connected".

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
| `ADMIN_EMAIL` | The account that registers with this email becomes the first admin |
| `DAILY_API_KEY` | Video rooms |
| `RESEND_API_KEY` | Email notifications |

## Team

- [@sahanapu](https://github.com/sahanapu)
- [@12345mustafa54321](https://github.com/12345mustafa54321)
- [@Sribb](https://github.com/Sribb)
