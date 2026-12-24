import { useId, type ComponentProps } from 'react';

type TextareaProps = ComponentProps<'textarea'> & {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  /** The server's limit. Shown as a live count under the box. */
  maxLength: number;
};

/** A long text field that grows as you type, with the same label, hint and error wiring as Input. */
export function Textarea({ label, hint, error, value, maxLength, className = '', ...rest }: TextareaProps) {
  const id = useId();
  const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ') || undefined;

  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      {hint && (
        <p id={`${id}-hint`} className="mb-1 text-sm text-muted">
          {hint}
        </p>
      )}
      <textarea
        rows={5}
        {...rest}
        id={id}
        value={value}
        maxLength={maxLength}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className={`block field-sizing-content min-h-32 w-full rounded-lg border bg-white px-3 py-2.5 transition-colors duration-150 placeholder:text-muted enabled:hover:border-ink ${error ? 'border-error' : 'border-line-strong'}`}
      />
      <div className="mt-1 flex justify-between gap-4 text-sm">
        <p id={`${id}-error`} className="text-error">
          {error}
        </p>
        <p className="shrink-0 text-muted tabular-nums">
          {value.length.toLocaleString()} of {maxLength.toLocaleString()}
        </p>
      </div>
    </div>
  );
}
