/**
 * Page — the one content frame, so gutters and reading width are decided once: Sourcing's
 * gutters (16px on a phone, 24px from `md`, 32px from `lg`) and a 1080px measure (`--content-max`),
 * centred. The page head runs full bleed and sticks under the top bar, as in Sourcing; the rules
 * live in styles/shell.css (`.page-frame`). Content scrolls in the shell's `<main>`.
 *
 * - default: the measure. Lists, forms, settings, detail pages.
 * - `wide`: the same gutters, no max-width. Dense tables that need the viewport.
 * - `fill`: a full-height workspace (the recipe canvas, the menu-sketch editor, version trees).
 *   No gutters, no measure, exactly the height of `<main>`, and nothing scrolls here: the
 *   workspace owns its own panes and their scroll.
 */
import { cn } from '@/lib/utils';

export function Page({
  wide = false,
  fill = false,
  className,
  children,
}: {
  /** Full-bleed width for dense data screens; keeps the gutters. */
  wide?: boolean;
  /** Full-height, full-bleed workspace with its own internal scroll. Overrides `wide`. */
  fill?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  if (fill) {
    return <div className={cn('flex h-full min-h-0 w-full flex-col overflow-hidden', className)}>{children}</div>;
  }
  return (
    <div
      className={cn(
        'page-frame flex w-full flex-col gap-6 p-4 pb-12 md:p-6 md:pb-12 lg:p-8 lg:pb-16',
        className
      )}
      data-wide={wide || undefined}
    >
      {children}
    </div>
  );
}
