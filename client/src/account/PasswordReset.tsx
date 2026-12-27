/** Getting back in: ask for a reset link, then use it to choose a new password. */
import { useState } from "react";
import { useReducer } from "spacetimedb/react";
import { reducers } from "../module_bindings";
import { useAction } from "../lib/action";
import { Problem } from "../ui/Problem";
import { PasswordInput } from "./PasswordInput";
import { passwordProblem } from "./passwords";

export function ForgotPassword() {
  const ask = useReducer(reducers.requestPasswordReset);
  const { busy, error, run } = useAction();
  const [sentTo, setSentTo] = useState("");
  if (sentTo)
    return (
      <p role="status">
        If {sentTo} has an account, a reset link is on its way. It works once,
        for one hour. Check your spam folder too.
      </p>
    );
  return (
    <>
      <p>
        Enter your email and we'll send you a link to choose a new password.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const email = String(new FormData(e.currentTarget).get("email"));
          void run(
            () => ask({ email }),
            () => setSentTo(email),
          );
        }}
      >
        <label>
          Email
          <input name="email" type="email" required autoComplete="email" />
        </label>
        <Problem text={error} />
        <button className="primary" disabled={busy}>
          {busy ? "One moment…" : "Send the link"}
        </button>
      </form>
    </>
  );
}

export function NewPassword({ code }: { code: string }) {
  const reset = useReducer(reducers.resetPassword);
  const { busy, error, run } = useAction();
  const [password, setPassword] = useState("");
  const [attempted, setAttempted] = useState(false);
  const weak = password ? passwordProblem(password) : "";
  return (
    <>
      <h1>Reset password</h1>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (weak) {
            setAttempted(true);
            return;
          }
          void run(
            () => reset({ code, password }),
            // Leaves the used link behind and opens the campus, signed in.
            () => location.replace("/dashboard"),
          );
        }}
      >
        <PasswordInput
          label="New password"
          hint={attempted && weak}
          value={password}
          autoComplete="new-password"
          onChange={(e) => setPassword(e.target.value)}
        />
        <Problem text={error} />
        <button className="primary" disabled={busy}>
          {busy ? "One moment…" : "Save and log in"}
        </button>
      </form>
    </>
  );
}
