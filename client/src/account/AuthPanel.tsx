/** Log in, sign up, or accept a mentor invite. Shown in the campus panel. */
import { useEffect, useState } from "react";
import { useProcedure, useReducer } from "spacetimedb/react";
import { procedures, reducers } from "../module_bindings";
import type { Level, Role } from "../module_bindings/types";
import { unwrap, useAction } from "../lib/action";
import { useLive } from "../lib/live";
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
import { passwordProblem } from "./passwords";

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

function rememberedEmail() {
  try {
    return localStorage.getItem("atria.email") ?? "";
  } catch {
    return "";
  }
}

export function AuthPanel() {
  const code = inviteCode();
  const [mode, setMode] = useState<
    "login" | "role" | "signup" | "invite" | "forgot"
  >(code ? "invite" : "login");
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
  const [attempted, setAttempted] = useState(false);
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
  const { loggedOut } = useLive();
  const ended = loggedOut || new URLSearchParams(location.search).has("out");
  const other = mode === "login" ? "role" : "login";
  const change = (to: typeof mode) => (
    <button
      type="button"
      className="switch"
      onClick={() => {
        setAttempted(false);
        setPassword("");
        setMode(to);
        setError("");
      }}
    >
      {to === "role" ? (
        <>
          Don’t have an account? <strong>Sign up</strong>
        </>
      ) : to === "forgot" ? (
        "Forgot password?"
      ) : (
        "Already have an account? Log in"
      )}
    </button>
  );
  if (resetCode()) return <NewPassword code={resetCode()} />;
  if (mode === "role")
    return (
      <>
        <h1>Choose your role</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setMode("signup");
          }}
        >
          <RolePicker
            role={role}
            level={level}
            change={(role, level) => {
              setRole(role);
              if (role === "Mentor") setMode("signup");
              setLevel(level);
            }}
          />
          <button className="primary">Continue</button>
        </form>
        {change("login")}
      </>
    );
  if (mode === "forgot")
    return (
      <>
        <ForgotPassword />
        {change("login")}
      </>
    );
  return (
    <>
      <h1>
        {mode === "login" ? (
          "Log in"
        ) : mode === "invite" ? (
          "Join MentorshipMatch"
        ) : role === "Mentor" ? (
          <span className="mentor-signup">Become a mentor</span>
        ) : (
          "Create account"
        )}
      </h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (weak) {
            setAttempted(true);
            return;
          }
          const form = new FormData(e.currentTarget);
          if (mode === "login" && form.has("remember")) {
            try {
              localStorage.setItem("atria.email", String(form.get("email")));
            } catch {}
          }
          void run(() => submit(form));
        }}
      >
        {mode === "login" && ended && (
          <p role="status">You were logged out. Log in again to continue.</p>
        )}
        {mode === "signup" && (
          <>
            <label>
              {role === "Company" ? "Company name" : "Name"}
              <input name="name" required maxLength={60} autoComplete="name" />
            </label>
          </>
        )}
        {mode !== "invite" && (
          <label>
            Email
            <input
              name="email"
              type="email"
              required
              autoComplete="email"
              defaultValue={mode === "login" ? rememberedEmail() : ""}
            />
          </label>
        )}
        <PasswordInput
          label="Password"
          hint={attempted && weak}
          value={password}
          autoComplete={creating ? "new-password" : "current-password"}
          onChange={(e) => setPassword(e.target.value)}
        />
        {mode === "login" && (
          <div className="login-options">
            <label>
              <input
                type="checkbox"
                defaultChecked={!!rememberedEmail()}
                onChange={(e) => {
                  if (!e.target.checked) {
                    try {
                      localStorage.removeItem("atria.email");
                    } catch {}
                  }
                }}
                name="remember"
              />{" "}
              Remember email
            </label>
            {change("forgot")}
          </div>
        )}
        <Problem text={error} />
        <button className="primary" disabled={busy}>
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

      {mode === "signup" ? (
        <button
          type="button"
          className="switch"
          onClick={() => {
            setAttempted(false);
            setError("");
            setMode("role");
          }}
        >
          Back to role selection
        </button>
      ) : (
        change(other)
      )}
    </>
  );
}
