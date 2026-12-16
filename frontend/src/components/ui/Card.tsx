/**
 * Card — as Mission Sourcing: a white surface with a 1px border token edge, 12px corner, NO
 * shadow. Resting surfaces use a line; only things that float get a shadow.
 *
 * Unlike Workforce's card, the padding sits on the Card itself (p-5) and the parts stack inside
 * it — that is the shape ~35 Recipes call sites already use, so it is kept. Pass `p-0` for a
 * frame around edge-to-edge content.
 */
import { forwardRef, type HTMLAttributes } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  /** Beige tile on a white ground (dashboard widgets, nested rows). */
  sunken?: boolean;
  /** The whole card is a link or opens something: pointer and a stronger hairline on hover. */
  interactive?: boolean;
}

export const Card = forwardRef<HTMLDivElement, CardProps>(
  ({ className, sunken, interactive, ...props }, ref) => (
    <div
      ref={ref}
      className={cn(
        'rounded-card border p-5 text-card-foreground',
        sunken ? 'bg-surface-sunken' : 'bg-card',
        interactive &&
          'cursor-pointer transition-[border-color,background-color] duration-(--dur-quick) hover:border-border-strong',
        className
      )}
      {...props}
    />
  )
);
Card.displayName = 'Card';

export const CardHeader = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('flex items-start justify-between gap-2', className)} {...props} />
  )
);
CardHeader.displayName = 'CardHeader';

interface CardTitleProps extends HTMLAttributes<HTMLHeadingElement> {
  /** The card's icon: a Lucide icon, drawn 16px at stroke 1.5 in secondary ink. */
  icon?: LucideIcon;
}

/**
 * One title style for every card, as Sourcing: an optional icon, then the title at 17px medium.
 * Cards pass `icon` and never set their own size, weight or icon markup.
 */
export const CardTitle = forwardRef<HTMLHeadingElement, CardTitleProps>(
  ({ className, icon: Icon, children, ...props }, ref) => (
    <h3
      ref={ref}
      data-slot="card-title"
      className={cn('flex min-w-0 items-center gap-2 text-title leading-tight font-medium tracking-tight text-ink', className)}
      {...props}
    >
      {Icon && (
        <Icon
          data-slot="card-title-icon"
          className="size-4 shrink-0 text-ink-secondary"
          strokeWidth={1.5}
          aria-hidden
        />
      )}
      {children}
    </h3>
  )
);
CardTitle.displayName = 'CardTitle';

export const CardDescription = forwardRef<HTMLParagraphElement, HTMLAttributes<HTMLParagraphElement>>(
  ({ className, ...props }, ref) => (
    <p ref={ref} className={cn('text-sm text-muted-foreground', className)} {...props} />
  )
);
CardDescription.displayName = 'CardDescription';

export const CardContent = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mt-3 text-sm text-muted-foreground', className)} {...props} />
  )
);
CardContent.displayName = 'CardContent';

export const CardFooter = forwardRef<HTMLDivElement, HTMLAttributes<HTMLDivElement>>(
  ({ className, ...props }, ref) => (
    <div ref={ref} className={cn('mt-4 flex items-center gap-3 border-t border-border pt-4', className)} {...props} />
  )
);
CardFooter.displayName = 'CardFooter';
