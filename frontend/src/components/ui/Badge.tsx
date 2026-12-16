/**
 * Badge / status pill, as Sourcing: a 20px pill, 11px/500, sentence case, tint + matching text.
 * The ONLY place functional hues appear — never style a badge with the brand accent.
 *
 * - `neutral` (default): the sunken grey pill for plain tags, counts and units.
 * - Semantic: `success`, `warning`, `danger`, `info`.
 * - Status (Tier-2): `draft`, `pending`, `settled`, `attention`, `blocked`, `alt`.
 *
 * Pre-redesign names map on: `default` / `secondary` / `unit` → neutral, `destructive` → danger.
 */
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type StatusVariant = 'draft' | 'pending' | 'settled' | 'attention' | 'blocked' | 'alt';
export type SemanticVariant = 'success' | 'warning' | 'danger' | 'info';
type LegacyVariant = 'default' | 'secondary' | 'unit' | 'destructive';

export type BadgeVariant = 'neutral' | SemanticVariant | StatusVariant;

const variants: Record<BadgeVariant | LegacyVariant, string> = {
  neutral: 'bg-secondary text-secondary-foreground dark:border-border',
  default: 'bg-secondary text-secondary-foreground dark:border-border',
  secondary: 'bg-secondary text-secondary-foreground dark:border-border',
  unit: 'bg-secondary text-secondary-foreground dark:border-border',
  success: 'bg-success-tint text-success',
  warning: 'bg-warning-tint text-warning',
  danger: 'bg-error-tint text-error',
  destructive: 'bg-error-tint text-error',
  info: 'bg-info-tint text-info',
  draft: 'status-draft',
  pending: 'status-pending',
  settled: 'status-settled',
  attention: 'status-attention',
  blocked: 'status-blocked',
  alt: 'status-alt',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant | LegacyVariant;
}

export function Badge({ className, variant = 'neutral', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-5 items-center rounded-badge border border-transparent px-2 text-figure-xs font-medium whitespace-nowrap',
        variants[variant],
        className
      )}
      {...props}
    />
  );
}
