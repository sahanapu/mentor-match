/** A password box with a way to check what you typed. */
import { useState, type InputHTMLAttributes, type ReactNode } from "react";

export function PasswordInput({
  label,
  hint,
  ...props
}: {
  label: string;
  /** Shown under the box, such as what a new password needs. */
  hint?: ReactNode;
} & InputHTMLAttributes<HTMLInputElement>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="passwordInput">
      <label>
        {label}
        <input {...props} type={shown ? "text" : "password"} required />
        {hint && <small>{hint}</small>}
      </label>
      <button
        type="button"
        aria-pressed={shown}
        onClick={() => setShown(!shown)}
      >
        Show password
      </button>
    </div>
  );
}
