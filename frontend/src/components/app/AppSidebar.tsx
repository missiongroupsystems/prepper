'use client';

/**
 * The rail, as Mission Sourcing's (Launchpad frame) — 240px on the sunken sidebar surface, a
 * line on its right edge. Top to bottom: the "Mission Recipes" wordmark at the rail's head, the
 * grouped nav under sentence-case group headers, then the account row and the collapse button
 * side by side at its foot. Hidden below `lg`, where `MobileMenu` takes over.
 *
 * Rows are 36px, secondary ink at rest; the page you are on is the selected fill at weight 500,
 * no edge bar and no colour. Collapsed (56px) shows icons only. This file just marks the parts (`rail-label`,
 * `rail-eyebrow`, the two logos); `styles/shell.css` decides what shows from `<html
 * data-sidebar>`, so the server render needs no stored value and a reload never flashes. When
 * collapsed, each link's label is its `aria-label` and a `data-tip` label shows on hover and
 * keyboard focus.
 */
import { Fragment } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import { cn } from '@/lib/utils';
import { BrandLogo } from '@/components/brand';
import { HOME_HREF, isNavItemActive, type NavItem } from './nav';
import { UserChip } from './UserChip';
import { applySidebarMode, readSidebarMode } from './sidebar-mode';

const EYEBROW_CLASSES = 'rail-eyebrow nav-eyebrow select-none px-2 pb-1';

function toggleSidebar() {
  const current = readSidebarMode(document.documentElement.dataset.sidebar);
  applySidebarMode(current === 'collapsed' ? 'expanded' : 'collapsed');
}

function SidebarToggle() {
  // One name per state; shell.css shows only the current one (`display: none` also drops the
  // other from the accessibility tree).
  return (
    <button
      type="button"
      onClick={toggleSidebar}
      data-tip="Expand sidebar"
      className="grid size-9 shrink-0 place-items-center rounded-button text-ink-secondary transition-colors duration-(--dur-quick) hover:bg-accent hover:text-foreground"
    >
      <PanelLeftClose className="rail-label size-4" strokeWidth={1.5} aria-hidden="true" />
      <span className="rail-label sr-only">Collapse sidebar</span>
      <PanelLeftOpen className="rail-collapsed-only size-4" strokeWidth={1.5} aria-hidden="true" />
      <span className="rail-collapsed-only sr-only">Expand sidebar</span>
    </button>
  );
}

export function AppSidebar({ items }: { items: readonly NavItem[] }) {
  const pathname = usePathname();

  return (
    <aside className="app-rail relative hidden h-full shrink-0 lg:block" aria-label="Sidebar">
      <div className="flex h-full flex-col border-r border-border bg-sidebar">
        <div className="rail-logo flex h-bar shrink-0 items-center px-4">
          <Link href={HOME_HREF} className="inline-flex w-fit items-center rounded-item" aria-label="Mission Recipes home">
            <BrandLogo variant="full" className="rail-logo-short h-7 w-auto text-foreground" />
            <BrandLogo variant="mark" className="rail-logo-mark size-7 text-foreground" />
          </Link>
        </div>

        <nav aria-label="Main" className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto px-2 py-2">
          {items.map((item, i) => {
            const Icon = item.icon;
            const active = isNavItemActive(item, pathname);
            const showEyebrow = item.group !== items[i - 1]?.group;
            return (
              <Fragment key={item.href}>
                {showEyebrow && (
                  // Collapsed, the eyebrow's text hides and it becomes a hairline divider.
                  <p className={cn(EYEBROW_CLASSES, i === 0 ? 'rail-eyebrow-first pt-1' : 'pt-4')}>
                    <span className="rail-eyebrow-text">{item.group}</span>
                  </p>
                )}
                <Link
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  aria-label={item.label}
                  data-tip={item.label}
                  className={cn(
                    'relative flex h-9 w-full items-center gap-2.5 whitespace-nowrap rounded-control px-2 text-sm transition-colors duration-(--dur-quick)',
                    active
                      ? 'bg-surface-selected font-medium text-foreground'
                      : 'font-normal text-ink-secondary hover:bg-surface-hover hover:text-foreground'
                  )}
                >
                  <Icon
                    className="size-4 shrink-0"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                  <span className="rail-label truncate">{item.label}</span>
                </Link>
              </Fragment>
            );
          })}
        </nav>

        {/* The account at the rail's foot, beside the collapse toggle (as Sourcing / Launchpad). */}
        <div className="rail-foot flex items-center gap-1 border-t border-border p-2">
          <div className="min-w-0 flex-1">
            <UserChip />
          </div>
          <SidebarToggle />
        </div>
      </div>
    </aside>
  );
}
