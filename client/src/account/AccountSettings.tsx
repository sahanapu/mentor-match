/** Password, connected sign-ins, other devices and deleting the account. */
import { useEffect, useState } from "react";
import { useReducer, useTable } from "spacetimedb/react";
import { reducers, tables } from "../module_bindings";
import { useAction } from "../lib/action";
import { resetIdentity } from "../lib/conn";
import { useMember } from "../lib/live";
import {
  appleId,
  googleId,
  prepareApple,
  startApple,
  startGoogle,
} from "../lib/providers";
import { say } from "../lib/toast";
import { Problem } from "../ui/Problem";
import { PasswordInput } from "./PasswordInput";
import { passwordProblem, passwordRule } from "./passwords";

/** The campus shows these in its Settings panel. Mentors have them on a page of their own. */
export function AccountSettings() {
  return (
    <>
      <article>
        <strong>Password</strong>
        <PasswordForm />
      </article>
      <Providers />
      <OtherDevices />
      <DeleteAccount />
    </>
  );
}

function PasswordForm() {
  const { me } = useMember();
  const change = useReducer(reducers.changePassword);
  const { busy, error, run } = useAction();
  const [next, setNext] = useState("");
  const [saved, setSaved] = useState(false);
  const weak = next ? passwordProblem(next) : "";
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const oldPassword = String(new FormData(form).get("old") ?? "");
        void run(
          () => change({ oldPassword, newPassword: next }),
          () => {
            form.reset();
            setNext("");
            setSaved(true);
          },
        );
      }}
    >
      {me.hasPassword && (
        <PasswordInput
          label="Current password"
          name="old"
          autoComplete="current-password"
        />
      )}
      <PasswordInput
        label="New password"
        hint={weak || passwordRule}
        value={next}
        autoComplete="new-password"
        onChange={(e) => {
          setNext(e.target.value);
          setSaved(false);
        }}
      />
      <Problem text={error} />
      <button className="primary" disabled={busy || !!weak || !next}>
        {me.hasPassword ? "Change password" : "Set a password"}
      </button>
      {saved && (
        <small role="status">Saved. Your other devices are logged out.</small>
      )}
    </form>
  );
}

function OtherDevices() {
  const logout = useReducer(reducers.logoutOthers);
  const { busy, error, run } = useAction();
  return (
    <article>
      <strong>Other devices</strong>
      <p>Used a shared computer? This keeps you logged in only here.</p>
      <button
        type="button"
        disabled={busy}
        onClick={() =>
          void run(
            () => logout(),
            () => say("Your other devices are logged out."),
          )
        }
      >
        Log out other devices
      </button>
      <Problem text={error} />
    </article>
  );
}

/** Closed at first, so nobody deletes anything by accident. */
function DeleteAccount() {
  const { me } = useMember();
  const remove = useReducer(reducers.deleteMyAccount);
  const { busy, error, run } = useAction();
  // An admin can't leave this way, or nobody might be left in charge.
  if (me.role.tag === "Admin") return null;
  return (
    <details>
      <summary>Delete my account</summary>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          const password = String(form.get("password") ?? "");
          void run(() => remove({ password }), resetIdentity);
        }}
      >
        <p>
          This deletes your profile, chats, sessions, reviews and posts for
          everyone. It can't be undone.
        </p>
        {me.hasPassword ? (
          <PasswordInput
            label="Your password"
            name="password"
            autoComplete="current-password"
          />
        ) : (
          <label className="check">
            <input type="checkbox" required />I understand that this can't be
            undone.
          </label>
        )}
        <Problem text={error} />
        <button className="primary" disabled={busy}>
          Delete my account
        </button>
      </form>
    </details>
  );
}

function Providers() {
  const [connected] = useTable(tables.myProviders);
  useEffect(prepareApple, []);
  const begin = useReducer(reducers.beginProviderSignIn);
  const disconnect = useReducer(reducers.disconnectProvider);
  const { busy, error, run } = useAction();
  const all = [
    { tag: "Google", id: googleId, start: startGoogle },
    { tag: "Apple", id: appleId, start: startApple },
  ] as const;
  const shown = all.filter(
    ({ tag, id }) => id || connected.some((c) => c.provider.tag === tag),
  );
  if (!shown.length) return null;
  return (
    <article>
      <strong>Other ways to log in</strong>
      {shown.map(({ tag, start }) => {
        const on = connected.some((c) => c.provider.tag === tag);
        return (
          <div className="row" key={tag}>
            {tag}
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void run(
                  () =>
                    on
                      ? disconnect({ provider: { tag } })
                      : start(begin, "/dashboard?panel=settings"),
                  () => on && say(tag + " disconnected."),
                )
              }
            >
              {on ? "Disconnect" : "Connect"}
            </button>
          </div>
        );
      })}
      <Problem text={error} />
    </article>
  );
}
