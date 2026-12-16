/**
 * Page head, as Mission Sourcing's `PageHeader`: sticky and full bleed under the top bar, with
 * 16px of air above and below its rule. An optional 12px eyebrow, the 17px medium title, a
 * one-line description in secondary ink, and the page's actions on the right. It pulls up over
 * the page's top padding only when it is the page's first child (`first:-mt-*`). The page's
 * primary action lives in `actions`, once: one primary at most, then secondaries. On a phone
 * the actions wrap under the title and the primary leads.
 */
import { cn } from '@/lib/utils';

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  /** Sentence-case kicker naming the section, e.g. "Kitchen · Dishes". */
  eyebrow?: string;
  title: string;
  description?: React.ReactNode;
  /** Right-aligned controls. */
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <header
      data-page-head
      className={cn(
        'sticky top-0 z-10 flex min-h-12 flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border bg-background/90 py-4 backdrop-blur-md first:-mt-4 md:first:-mt-6 lg:first:-mt-8',
        className
      )}
    >
      <div className="flex min-w-0 flex-col gap-0.5">
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h1 className="text-title font-medium tracking-tight text-pretty">{title}</h1>
        {description && <p className="max-w-[72ch] text-meta text-pretty text-ink-secondary">{description}</p>}
      </div>
      {/* min-w-0, not shrink-0: allowed to shrink, the slot drops to its own line and its
          buttons wrap inside it. On a phone the primary leads, under the thumb (as Sourcing). */}
      {actions && (
        <div className="flex min-w-0 flex-wrap items-center gap-2 max-md:[&_:has(>[data-variant=primary])]:order-first max-md:[&_[data-variant=primary]]:order-first">
          {actions}
        </div>
      )}
    </header>
  );
}
