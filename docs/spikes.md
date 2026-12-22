# Spike Results

Answers to the technical unknowns in Phase 0. Measured with a throwaway module, not kept in this repo.

## Password hashing in a reducer (TASK-003): works

argon2id from the `argon2` 0.5 crate, salt from 16 `ctx.rng()` bytes through `SaltString::encode_b64`. Local server, SpacetimeDB 2.14.1, Apple silicon, Dec 22, 2026.

| Memory (m) | t | p | Hash | Verify |
|---|---|---|---|---|
| 19,456 KiB | 2 | 1 | 63-72 ms | 70-77 ms |
| 8,192 KiB | 2 | 1 | 30 ms | 33 ms |

**Decision:** m = 19,456, t = 2, p = 1. The right password verified and a wrong one did not.
**Still open:** Maincloud timing. Reducers run one at a time, so each login holds up other writes for about this long.

## Outside API calls from a procedure (TASK-002): works locally, Maincloud not tested

A procedure using `ctx.http.get` reached `https://api.daily.co/v1/` from a local server. Not yet measured on Maincloud, where the 500 ms limit matters. That needs a Maincloud login.

## Settings at publish time: works locally, Maincloud not tested

SpacetimeDB 2.14 modules can declare environment settings (`#[spacetimedb::env]`), filled in by `spacetime publish` from the shell. This replaces the planned `app_secret` table and `admin_set_secret` reducer, and keeps the admin's email out of this public repo. Values are stored in plain text and anyone who can manage the database can read them.
