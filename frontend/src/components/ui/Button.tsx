'use client';

/**
 * Button — Mission Sourcing's button (components/ui/button.tsx): a pill with an ink primary,
 * a filled grey secondary, a text-only ghost and a danger fill. Hover lifts the fill 12% toward
 * white; press dips the button to 94% (off under reduced motion); disabled is the control-off
 * fill, never a faded copy.
 *
 * Sizes are explicit heights so a button, an input and a select in one row share a baseline:
 * `sm` 32 · `md` 36 · `lg` 40 · `icon` 36 square · `icon-sm` 32 square. Below `sm` (a phone)
 * every size steps up to the 44px touch minimum (40px for `sm` / `icon-sm`).
 *
 * The pre-redesign names still work so no call site has to change: `default` → primary,
 * `outline` → secondary, `destructive` → danger; size `default` → md.
 */
import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { ArrowRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Spinner } from './Spinner';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg' | 'icon' | 'icon-sm';

type LegacyVariant = 'default' | 'outline' | 'destructive';
type LegacySize = 'default';

const LEGACY_VARIANTS: Record<LegacyVariant, ButtonVariant> = {
  default: 'primary',
  outline: 'secondary',
  destructive: 'danger',
};

const base =
  'inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-button border border-transparent font-medium whitespace-nowrap select-none ' +
  'transition-[color,background-color,border-color,transform] duration-[180ms] ease-settle ' +
  'active:not-disabled:scale-[0.94] motion-reduce:active:not-disabled:scale-100 ' +
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 ' +
  'disabled:cursor-not-allowed [&_svg]:shrink-0';

const sizes: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-meta max-sm:h-10',
  md: 'h-9 px-4 text-sm max-sm:h-11',
  lg: 'h-10 px-5 text-sm max-sm:h-11',
  icon: 'size-9 px-0 max-sm:size-11',
  'icon-sm': 'size-8 px-0 max-sm:size-10',
};

const variants: Record<ButtonVariant, string> = {
  // Ink fill — the one primary action per view.
  primary:
    'bg-primary font-semibold text-primary-foreground hover:bg-[color-mix(in_oklab,var(--color-primary),white_12%)] active:bg-[color-mix(in_oklab,var(--color-primary),white_20%)] disabled:bg-control-off disabled:text-ink-tertiary',
  // A grey fill — the default non-primary action.
  secondary:
    'bg-surface-hover text-foreground hover:bg-surface-selected aria-expanded:bg-surface-selected disabled:bg-control-off disabled:text-ink-tertiary',
  ghost:
    'text-ink-secondary hover:bg-accent hover:text-foreground aria-expanded:bg-accent disabled:text-ink-tertiary',
  // Destructive confirm — the error fill, never the brand.
  danger:
    'bg-destructive font-semibold text-destructive-foreground hover:bg-[color-mix(in_oklab,var(--color-destructive),white_12%)] disabled:bg-control-off disabled:text-ink-tertiary',
};

function resolveVariant(variant: ButtonVariant | LegacyVariant): ButtonVariant {
  return variant in LEGACY_VARIANTS ? LEGACY_VARIANTS[variant as LegacyVariant] : (variant as ButtonVariant);
}

/** The Button classes, for an anchor or `<Link>` that must look like one. */
export function buttonClasses(
  variant: ButtonVariant | LegacyVariant = 'secondary',
  size: ButtonSize | LegacySize = 'md',
  className?: string
): string {
  return cn(base, sizes[size === 'default' ? 'md' : size], variants[resolveVariant(variant)], className);
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant | LegacyVariant;
  size?: ButtonSize | LegacySize;
  /** Disables the button and shows a spinner before the label. For a fixed-width pending state use PendingButton. */
  loading?: boolean;
  /** Append a decorative trailing arrow. */
  withArrow?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    { className, variant = 'primary', size = 'md', loading = false, withArrow, disabled, children, ...props },
    ref
  ) => (
    <button
      ref={ref}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-variant={resolveVariant(variant)}
      className={buttonClasses(variant, size, className)}
      {...props}
    >
      {loading && <Spinner className="border-current/25 border-t-current" />}
      {children}
      {withArrow && <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden="true" />}
    </button>
  )
);

Button.displayName = 'Button';
