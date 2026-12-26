/** Add someone, find anyone, fix their profile, change their role, suspend or delete them. */
import { useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { reducers, tables } from "../module_bindings";
import type { AdminUser, Role } from "../module_bindings/types";
import { Find } from "../centers/Tools";
import { useAction } from "../lib/action";
import { useMember } from "../lib/live";
import { useQuery } from "../lib/query";
import { randomCode } from "../lib/randomCode";
import { showDay } from "../lib/time";
import { say } from "../lib/toast";
import { Modal } from "../ui/Modal";
import { PersonLink } from "../ui/PersonLink";
import { Problem } from "../ui/Problem";
import { Sure } from "../ui/Sure";

const roles = ["Student", "Mentor", "Company", "Admin"] as const;

const aRole = {
  Student: "a student",
  Mentor: "a mentor",
  Company: "a company",
  Admin: "an admin",
};

export function People() {
  const live = useMember();
  const [users] = useTable(tables.adminUsers);
  const [text, setText] = useState("");
  // Reports link here with `?person=12`, to open that account right away.
  const [picked, pick] = useState(useQuery().id("person"));
  const [adding, setAdding] = useState(false);
  const rows = users
    .filter((u) =>
      [live.nameOf(u.id), u.email, u.role.tag, u.status.tag]
        .join(" ")
        .toLowerCase()
        .includes(text.trim().toLowerCase()),
    )
    .sort((a, b) => Number(b.id - a.id));
  const user = users.find((u) => u.id === picked);
  return (
    <>
      <div className="tools flex">
        <Find placeholder="Name, email or role" value={text} change={setText} />
        <button className="dark" onClick={() => setAdding(true)}>
          Add someone
        </button>
      </div>
      <div
        className="tableWrap"
        role="region"
        aria-label="Everyone"
        tabIndex={0}
      >
        <table>
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Change</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((u) => (
              <tr key={String(u.id)}>
                <td>
                  <PersonLink id={u.id} />
                </td>
                <td>{u.email}</td>
                <td>{u.role.tag}</td>
                <td>
                  {u.status.tag === "Suspended"
                    ? "Suspended"
                    : live.profileOf(u.id)?.onboarded || u.role.tag === "Admin"
                      ? "Active"
                      : "Setting up"}
                </td>
                <td>{showDay(u.createdAt)}</td>
                <td>
                  <button onClick={() => pick(u.id)}>Manage</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!rows.length && <p className="blank">Nobody matches.</p>}
      </div>
      {adding && (
        <Modal close={() => setAdding(false)}>
          <AddPerson />
        </Modal>
      )}
      {user && (
        <Modal key={String(user.id)} close={() => pick(undefined)}>
          <Manage user={user} close={() => pick(undefined)} />
        </Modal>
      )}
    </>
  );
}

/** Makes an account with an invite link. The person sets their own password with it. */
function AddPerson() {
  const add = useReducer(reducers.adminAddUser);
  const { busy, error, run } = useAction();
  const [link, setLink] = useState("");
  return (
    <>
      <h2>Add someone</h2>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const text = (name: string) => String(form.get(name) ?? "");
          const inviteCode = randomCode();
          void run(
            () =>
              add({
                name: text("name"),
                email: text("email"),
                role: { tag: text("role") as Role["tag"] },
                inviteCode,
              }),
            () => setLink(location.origin + "/invite#" + inviteCode),
          );
        }}
      >
        <label>
          Name
          <input name="name" required maxLength={60} />
        </label>
        <label>
          Email
          <input name="email" type="email" required maxLength={254} />
        </label>
        <label>
          Role
          <select name="role">
            {roles.map((role) => (
              <option key={role}>{role}</option>
            ))}
          </select>
        </label>
        <Problem text={error} />
        <button className="dark" disabled={busy}>
          Make their invite link
        </button>
      </form>
      {link && (
        <label>
          Send them this link yourself. It works once. You can also find it
          under Mentor lists.
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      )}
    </>
  );
}

function Manage({ user, close }: { user: AdminUser; close: () => void }) {
  const live = useMember();
  const edit = useReducer(reducers.adminEditProfile);
  const setRole = useReducer(reducers.adminSetRole);
  const setStatus = useReducer(reducers.adminSetUserStatus);
  const remove = useReducer(reducers.adminDeleteUser);
  const { busy, error, run } = useAction();
  const [saved, setSaved] = useState(false);
  const [role, pickRole] = useState(user.role.tag);
  const profile = live.profileOf(user.id);
  const self = user.id === live.me.id;
  const suspended = user.status.tag === "Suspended";
  const change = (tag: AdminUser["status"]["tag"]) =>
    setStatus({ userId: user.id, status: { tag } });
  const field = (name: string, label: string, value = "", max = 80) => (
    <label>
      {label}
      <input name={name} defaultValue={value} maxLength={max} />
    </label>
  );
  return (
    <>
      <h2>{live.nameOf(user.id)}</h2>
      <small>{user.email}</small>
      <form
        onChange={() => setSaved(false)}
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const text = (name: string) => String(form.get(name) ?? "");
          void run(
            () =>
              edit({
                userId: user.id,
                displayName: text("displayName"),
                headline: text("headline"),
                field: text("field"),
                org: text("org"),
              }),
            () => setSaved(true),
          );
        }}
      >
        {field("displayName", "Name", profile?.displayName, 60)}
        {field("headline", "Headline", profile?.headline)}
        {field("field", "Field", profile?.field, 60)}
        {field("org", "School or organization", profile?.org)}
        <button className="dark" disabled={busy}>
          Save profile
        </button>
        {saved && <small role="status">Saved.</small>}
      </form>
      {self ? (
        <small>
          You can't change your own role, or suspend or delete yourself.
        </small>
      ) : (
        <>
          <label>
            Role
            <select
              value={role}
              disabled={busy}
              onChange={(e) => pickRole(e.target.value as Role["tag"])}
            >
              {roles.map((name) => (
                <option key={name}>{name}</option>
              ))}
            </select>
          </label>
          {role !== user.role.tag && (
            <Sure
              yes={"Yes, make them " + aRole[role]}
              warning={
                role === "Admin"
                  ? "Admins can see and change everything. Their mentorships and open listings end."
                  : "Their mentorships, sessions and open listings end."
              }
              busy={busy}
              go={() =>
                void run(
                  () => setRole({ userId: user.id, role: { tag: role } }),
                  () => say("Role changed."),
                )
              }
            >
              Change role
            </Sure>
          )}
          {suspended ? (
            <button
              className="dark"
              disabled={busy}
              onClick={() => void run(() => change("Active"))}
            >
              Let them back in
            </button>
          ) : (
            <Sure
              yes="Yes, suspend them"
              warning="This logs them out and hides them. Their mentorships, sessions and open listings end, even if you let them back in later."
              busy={busy}
              go={() => void run(() => change("Suspended"))}
            >
              Suspend
            </Sure>
          )}
          {!suspended && <ResetLink userId={user.id} />}
          <Sure
            yes="Yes, delete everything"
            warning={`This deletes the account of ${live.nameOf(user.id)}, with every chat, session, review and post in it. It can't be undone. To keep the history, suspend them instead.`}
            busy={busy}
            go={() =>
              void run(
                () => remove({ userId: user.id }),
                () => {
                  close();
                  say("Account deleted.");
                },
              )
            }
          >
            Delete account
          </Sure>
        </>
      )}
      <Problem text={error} />
    </>
  );
}

/** For someone who forgot their password and can't get the email. */
function ResetLink({ userId }: { userId: bigint }) {
  const save = useReducer(reducers.adminSaveResetCode);
  const { busy, error, run } = useAction();
  const [link, setLink] = useState("");
  return (
    <>
      {link ? (
        <label>
          Send them this link yourself. It works once, for one hour.
          <input readOnly value={link} onFocus={(e) => e.target.select()} />
        </label>
      ) : (
        <button
          disabled={busy}
          onClick={() =>
            void run(async () => {
              const secret = randomCode();
              await save({ userId, secret });
              setLink(`${location.origin}/reset#${userId}.${secret}`);
            })
          }
        >
          Make a password reset link
        </button>
      )}
      <Problem text={error} />
    </>
  );
}
