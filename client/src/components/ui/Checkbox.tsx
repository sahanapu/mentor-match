import type { ComponentProps } from 'react';

export function Checkbox({ label, ...rest }: Omit<ComponentProps<'input'>, 'type'> & { label: string }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3">
      <input {...rest} type="checkbox" className="size-5 shrink-0 cursor-pointer accent-primary" />
      {label}
    </label>
  );
}
