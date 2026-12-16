/**
 * Input — Mission Sourcing's filled field (Launchpad): a grey fill, no resting border, a deeper
 * fill on hover and focus, and a soft ink hairline while focused (fields wear no focus outline;
 * globals.css). 10px corner, 36px tall, weight 400. `aria-invalid` draws the error border so a
 * failed field is visible before its message is read (pair it with `aria-describedby` → FieldError).
 *
 * Below `sm` the field is 44px with 16px text: 44px is the touch minimum, and iOS Safari zooms
 * into any focused field under 16px and never zooms back out.
 *
 * `controlClasses` is THE field look — Textarea, Select, SearchInput, NumericInput and
 * EditableCell all build on it, so a field restyle happens in one place.
 */
import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export const controlClasses =
  'w-full rounded-control border border-transparent bg-surface-hover px-3 text-sm leading-[1.45] font-normal text-foreground max-sm:text-base ' +
  'placeholder:text-ink-tertiary transition-colors duration-[120ms] hover:bg-surface-selected focus:bg-surface-selected ' +
  'focus-visible:outline-none focus-visible:border-[hsl(var(--ink)/0.24)] ' +
  'aria-invalid:border-error ' +
  'disabled:cursor-not-allowed disabled:bg-control-off disabled:text-ink-tertiary';

/** The field height: 36px, 44px below `sm`. */
export const controlHeight = 'h-9 max-sm:h-11';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type = 'text', ...props }, ref) => (
    <input ref={ref} type={type} className={cn(controlClasses, controlHeight, className)} {...props} />
  )
);
Input.displayName = 'Input';
