/** Log in, sign up, or accept a mentor invite. Shown in the campus panel. */
import { useEffect, useState } from "react";
import { useProcedure, useReducer } from "spacetimedb/react";
import { procedures, reducers } from "../module_bindings";
import type { Level, Role } from "../module_bindings/types";
import { unwrap, useAction } from "../lib/action";
import {
  appleId,
  googleId,
  prepareApple,
  startApple,
  startGoogle,
} from "../lib/providers";
import { Problem } from "../ui/Problem";
import { ForgotPassword, NewPassword } from "./PasswordReset";
import { AppleLogo, GoogleLogo } from "./ProviderLogos";
import { PasswordInput } from "./PasswordInput";
import { passwordProblem, passwordRule } from "./passwords";

export const roles: [Role["tag"], string][] = [
  ["Student", "I'm looking for a mentor"],
  ["Mentor", "I want to mentor students"],
  ["Company", "We offer competitions or externships"],
];

export function RolePicker({
  role,
  level,
  change,
}: {
  role: Role["tag"];
  level: Level["tag"];
  change: (role: Role["tag"], level: Level["tag"]) => void;
}) {
  return (
    <>
      <div className="rolePicker" role="radiogroup" aria-label="Account type">
        {roles.map(([tag, text]) => (
          <button
            type="button"
            role="radio"
            key={tag}
            aria-checked={role === tag}
            onClick={() =>
              change(tag, tag === "Student" ? "HighSchool" : "Professional")
            }
          >
            <strong>{tag}</strong>
            <small>{text}</small>
          </button>
        ))}
      </div>
      {role === "Student" && (
        <label>
          I'm in
          <select
            value={level}
            onChange={(e) => change(role, e.target.value as Level["tag"])}
          >
            <option value="HighSchool">High school</option>
            <option value="College">College</option>
          </select>
        </label>
      )}
    </>
  );
}

/**
 * The code in a link such as `/invite#abc123` or `/reset#12.abc123`. Browsers never send the
 * part after # to a server.
 */
const codeFor = (page: string) =>
  location.pathname.startsWith(page) ? location.hash.slice(1) : "";
export const inviteCode = () => codeFor("/invite");
export const resetCode = () => codeFor("/reset");

export function AuthPanel() {
  const code = inviteCode();
  const [mode, setMode] = useState<"login" | "signup" | "invite" | "forgot">(
    code ? "invite" : "login",
  );
  const [role, setRole] = useState<Role["tag"]>("Student");
  const [level, setLevel] = useState<Level["tag"]>("HighSchool");
  const [password, setPassword] = useState("");
  const { busy, error, setError, run } = useAction();
  const register = useReducer(reducers.register);
  const claim = useReducer(reducers.claimInvite);
  const begin = useReducer(reducers.beginProviderSignIn);
  const login = useProcedure(procedures.login);
  const creating = mode !== "login";
  useEffect(prepareApple, []);
  const weak = creating && password ? passwordProblem(password) : "";

  function submit(form: FormData) {
    const email = String(form.get("email"));
    const displayName = String(form.get("name"));
    if (mode === "login") return unwrap(login({ email, password }));
    if (mode === "invite") return claim({ code, password });
    return register({
      email,
      password,
      displayName,
      role: { tag: role },
      level: { tag: level },
    });
  }
  // Keeps `?next=…`, so signing in still leads to the page they wanted.
  const here = "/dashboard" + location.search;
  const other = mode === "login" ? "signup" : "login";
  const change = (to: typeof mode) => (
    <button
      type="button"
      className="switch"
      onClick={() => {
        setMode(to);
        setError("");
      }}
    >
      {to === "signup"
        ? "New here? Create an account"
        : to === "forgot"
          ? "Forgot your password?"
          : "Already have an account? Log in"}
    </button>
  );
  if (resetCode()) return <NewPassword code={resetCode()} />;
  if (mode === "forgot")
    return (
      <>
        <ForgotPassword />
        {change("login")}
      </>
    );
  return (
    <>
      <p>
        {mode === "invite"
          ? "You've been invited to join Atria. Choose a password to open your account."
          : mode === "signup"
            ? "Find people who have done what you want to do."
            : "Log in to pick up where you left off."}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const form = new FormData(e.currentTarget);
          void run(() => submit(form));
        }}
      >
        {mode === "signup" && (
          <>
            <RolePicker
              role={role}
              level={level}
              change={(role, level) => {
                setRole(role);
                setLevel(level);
              }}
            />
            <label>
              {role === "Company" ? "Company name" : "Name"}
              <input name="name" required maxLength={60} autoComplete="name" />
            </label>
          </>
        )}
        {mode !== "invite" && (
          <label>
            Email
            <input name="email" type="email" required autoComplete="email" />
          </label>
        )}
        <PasswordInput
          label="Password"
          hint={creating && (weak || passwordRule)}
          value={password}
          autoComplete={creating ? "new-password" : "current-password"}
          onChange={(e) => setPassword(e.target.value)}
        />
        <Problem text={error} />
        <button
          className="primary"
          disabled={busy || !!weak || (creating && !password)}
        >
          {busy
            ? "One moment…"
            : mode === "login"
              ? "Log in"
              : mode === "signup"
                ? "Create account"
                : "Open my account"}
        </button>
      </form>
      {mode !== "invite" && (googleId || appleId) && (
        <div className="providers">
          {googleId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => startGoogle(begin, here))}
            >
              <GoogleLogo /> Continue with Google
            </button>
          )}
          {appleId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void run(() => startApple(begin))}
            >
              <AppleLogo /> Continue with Apple
            </button>
          )}
        </div>
      )}
      {mode === "login" && change("forgot")}
      {change(other)}
    </>
  );
}
