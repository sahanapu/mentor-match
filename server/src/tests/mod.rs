//! Tests for the server's rules, run on an in-memory database with `cargo test`.
//!
//! `World` is a fresh database. `person("ana")` is one browser, so two names are two people.

mod accounts;
mod admin;
mod cancellations;
mod leaving;
mod matching;
mod mentorship;
mod mine;
mod outreach;
mod programs;
mod providers;
mod recovery;
mod removal;
mod resumes;
mod safety;

use crate::auth::{my_account, register};
use crate::booking::{add_slots, book_session, my_bookings, SessionMode, SlotTime};
use crate::profiles::{finish_onboarding, set_tags, update_profile};
use crate::profiles::{MeetingFormat, ProfileInput, TagKind};
use crate::requests::{my_requests, respond_request, send_request};
use crate::{Level, Role, Visibility};
use spacetimedb::test_utils::{TestAuth, TestContext};
use spacetimedb::{ConnectionId, ReducerContext, TimeDuration, Timestamp, ViewContext};

pub const PASSWORD: &str = "correct horse 7";
pub const HOUR: i64 = 3_600;
pub const NOTE: &str = "I would like help with my science fair project.";

pub struct World {
    pub ctx: TestContext,
}

/// The kind of code a browser makes.
pub const CODE: &str = "0123456789abcdef0123456789abcdef";

/// One browser. The same name always gets the same identity.
pub fn person(name: &str) -> TestAuth {
    token(serde_json::json!({ "iss": "https://browser.test", "sub": name }))
}

/// A connection opened with these token claims.
pub fn token(claims: serde_json::Value) -> TestAuth {
    TestAuth::from_jwt_payload(claims.to_string(), ConnectionId::from_u128(1)).unwrap()
}

impl World {
    /// A new database on Jan 5, 2027 with an admin email set.
    pub fn new() -> Self {
        let ctx = TestContext::new().unwrap();
        ctx.clock.set(Timestamp::from_micros_since_unix_epoch(
            1_799_150_400_000_000,
        ));
        ctx.set_env("ADMIN_EMAIL", "admin@example.com").unwrap();
        static SETUP: std::sync::OnceLock<String> = std::sync::OnceLock::new();
        let hash = SETUP.get_or_init(|| {
            ctx.with_reducer_tx(person("setup"), |tx| {
                crate::auth::hash_password(tx, PASSWORD)
            })
            .unwrap()
        });
        ctx.set_env("ADMIN_SETUP_HASH", hash.as_str()).unwrap();
        World { ctx }
    }

    /// Call a reducer as `name`.
    pub fn run(
        &self,
        name: &str,
        reducer: impl FnOnce(&ReducerContext) -> Result<(), String>,
    ) -> Result<(), String> {
        self.ctx.with_reducer_tx(person(name), reducer)
    }

    /// Read a view as `name`.
    pub fn see<T>(&self, name: &str, view: impl FnOnce(&ViewContext) -> T) -> T {
        view(&self.ctx.view_context(person(name)))
    }

    pub fn wait(&self, seconds: i64) {
        self.ctx
            .clock
            .advance(TimeDuration::from_micros(seconds * 1_000_000));
    }

    /// The moment this many seconds from now.
    pub fn later(&self, seconds: i64) -> Timestamp {
        self.ctx.clock.now() + TimeDuration::from_micros(seconds * 1_000_000)
    }

    /// Register someone and finish their setup. Returns their account id.
    pub fn join(&self, name: &str, role: Role) -> u64 {
        let email = format!("{name}@example.com");
        self.run(name, |ctx| {
            register(
                ctx,
                email,
                PASSWORD.into(),
                role,
                name.into(),
                Level::HighSchool,
            )
        })
        .unwrap();
        self.run(name, |ctx| update_profile(ctx, profile_input(name)))
            .unwrap();
        self.run(name, |ctx| {
            set_tags(
                ctx,
                TagKind::Interest,
                vec!["robotics".into(), "coding".into(), "design".into()],
            )
        })
        .unwrap();
        self.run(name, finish_onboarding).unwrap();
        self.see(name, my_account).unwrap().id
    }

    /// Ana asks Max, and Max accepts. Returns the request id and Max's account id.
    pub fn matched(&self) -> (u64, u64) {
        self.join("ana", Role::Student);
        let max = self.join("max", Role::Mentor);
        self.run("ana", |ctx| {
            send_request(ctx, max, "A robot arm".into(), NOTE.into())
        })
        .unwrap();
        let request = self.see("max", my_requests)[0].id;
        self.run("max", |ctx| respond_request(ctx, request, true))
            .unwrap();
        (request, max)
    }

    /// Ana books Max for an hour, starting in one hour. Returns the booking id.
    pub fn booked(&self) -> u64 {
        let (request, max) = self.matched();
        let slot = self.open_slot("max", max, 1);
        self.run("ana", |ctx| {
            book_session(ctx, request, slot, SessionMode::Video, "First chat".into())
        })
        .unwrap();
        let id = self.see("ana", my_bookings)[0].id;
        self.run("max", |ctx| crate::booking::respond_proposal(ctx, id, true))
            .unwrap();
        id
    }

    pub fn add_slot(
        &self,
        name: &str,
        starts_at: Timestamp,
        ends_at: Timestamp,
    ) -> Result<(), String> {
        self.run(name, |ctx| {
            add_slots(ctx, vec![SlotTime { starts_at, ends_at }])
        })
    }

    /// Open a one-hour slot that starts `hours` from now. Returns the slot id.
    pub fn open_slot(&self, name: &str, mentor_id: u64, hours: i64) -> u64 {
        use crate::booking::availability_slot__view;
        let (start, end) = (self.later(hours * HOUR), self.later((hours + 1) * HOUR));
        self.add_slot(name, start, end).unwrap();
        self.see(name, |ctx| {
            let slots = ctx.db.availability_slot().mentor_id().filter(mentor_id);
            slots
                .into_iter()
                .find(|slot| slot.starts_at == start)
                .unwrap()
                .id
        })
    }
}

pub fn profile_input(name: &str) -> ProfileInput {
    ProfileInput {
        display_name: name.into(),
        headline: "Builds robots".into(),
        field: "Engineering".into(),
        org: "Example High".into(),
        career: "Engineer".into(),
        format: MeetingFormat::Remote,
        bio: "Hello".into(),
        career_goals: "Become an engineer".into(),
        project: "A robot arm".into(),
        bio_visibility: Visibility::Public,
        goals_visibility: Visibility::Private,
    }
}
