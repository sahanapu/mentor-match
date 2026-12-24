import type { ComponentProps } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'light' | 'light-outline';
type Size = 'sm' | 'md';

const VARIANTS: Record<Variant, string> = {
  primary: 'border-transparent bg-primary text-white enabled:hover:bg-primary-hover [a&]:hover:bg-primary-hover',
  secondary: 'border-primary bg-white text-primary enabled:hover:bg-surface [a&]:hover:bg-surface',
  ghost: 'border-transparent text-primary enabled:hover:bg-surface [a&]:hover:bg-surface',
  // The last two are for blue backgrounds.
  light: 'border-transparent bg-white text-primary enabled:hover:bg-primary-soft [a&]:hover:bg-primary-soft',
  'light-outline': 'border-white text-white enabled:hover:bg-primary-hover [a&]:hover:bg-primary-hover',
};

const SIZES: Record<Size, string> = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-11 px-5 text-base',
};

/** The button look on its own, for links: `<Link className={buttonClass()}>`. */
export function buttonClass(variant: Variant = 'primary', size: Size = 'md'): string {
  return `inline-flex items-center justify-center gap-2 rounded-control border font-medium whitespace-nowrap transition duration-150 enabled:active:translate-y-px [a&]:active:translate-y-px disabled:cursor-not-allowed disabled:opacity-50 ${VARIANTS[variant]} ${SIZES[size]}`;
}

type ButtonProps = ComponentProps<'button'> & {
  variant?: Variant;
  size?: Size;
  /** Shows a spinner and blocks clicks while an action is running. */
  loading?: boolean;
};

export function Button({ variant, size, loading = false, disabled, className = '', children, ...rest }: ButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`${buttonClass(variant, size)} ${className}`}
    >
      {loading && (
        <span
          aria-hidden="true"
          className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      )}
      {children}
    </button>
  );
}
