import { useId, type ComponentProps } from 'react';

type InputProps = ComponentProps<'input'> & {
  label: string;
  /** Instructions shown before the user types, such as password rules. */
  hint?: string;
  /** What is wrong and how to fix it. Turns the border red. */
  error?: string;
};

/** A text field with its label, hint and error tied together for screen readers. */
export function Input({ label, hint, error, id, className = '', ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint && hintId, error && errorId].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1 block font-medium">
        {label}
      </label>
      {hint && (
        <p id={hintId} className="mb-1 text-sm text-muted">
          {hint}
        </p>
      )}
      <input
        {...rest}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`h-11 w-full rounded-lg border bg-white px-3 text-base transition-colors duration-150 placeholder:text-muted enabled:hover:border-ink disabled:cursor-not-allowed disabled:bg-surface disabled:text-muted ${error ? 'border-error' : 'border-line-strong'}`}
      />
      {error && (
        <p id={errorId} className="mt-1 text-sm text-error">
          {error}
        </p>
      )}
    </div>
  );
}
