import { useId, type ComponentProps } from 'react';

type SelectProps = ComponentProps<'select'> & {
  label: string;
  /** Each option as [value, words shown]. */
  options: readonly (readonly [string, string])[];
};

export function Select({ label, options, className = '', ...rest }: SelectProps) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block font-medium">
        {label}
      </label>
      <select
        {...rest}
        id={id}
        className="h-11 w-full rounded-lg border border-line-strong bg-white px-2 text-base transition-colors duration-150 enabled:hover:border-ink"
      >
        {options.map(([value, words]) => (
          <option key={value} value={value}>
            {words}
          </option>
        ))}
      </select>
    </div>
  );
}
