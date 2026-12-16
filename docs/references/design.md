# Mission Recipes design

> **Mission Recipes follows Mission Sourcing's design language** (Dani, 16 Dec 2026). Sourcing is the
> source of truth: `missiongroupsystems/geddit-one`, branch `dev/dani`, files
> `docs/references/design-system.md`, `frontend/app/globals.css` and `frontend/components/ui/`.
> When a screen here needs a decision this file does not cover, copy what Sourcing does.
> Workforce (Supapeople) was the earlier reference (0.1.2 to 0.1.8) and is not followed any more.

The feel in one sentence: **monochrome ink on white, colour kept for state, filled fields, pill
buttons, 1px borders, quiet motion.**

The code is the contract: `frontend/src/styles/tokens.css` (values), `frontend/src/app/globals.css`
(the `@theme` map and utilities), `frontend/src/styles/shell.css` (rail, top bar, page frame),
`frontend/src/components/ui/` (primitives). `/design-system` shows them live.

---

## 1. What we copied from Sourcing (0.2.0)

- **Tokens.** HSL triplets used as `hsl(var(--x))`, light and `.dark` values verbatim from
  Sourcing. `primary` / `brand` is ink (`#0d0d0d` light). `accent` is the **hover surface**, not a
  brand colour (`hover:bg-accent`). Feedback is `success` / `warning` / `info` / `error`, each with
  `-tint` and `-strong`.
- **Fonts.** Instrument Sans (UI, `--font-ui-body`), Geist (headings, `--font-ui-headline`),
  Geist Mono (codes, `--font-ui-code`), loaded with `next/font/google` in `app/layout.tsx`.
- **Type ladder.** `text-label` 10.5, `figure-xs` 11, `caption` 11.5, `meta` 13, `row` 13.5,
  `title-sm` 15, `title` 17, `display` 22, `page` 28. Weight 400 body, 500 emphasis, nothing bolder.
  Sentence case everywhere, nav eyebrows included.
- **Radius roles.** `mark` 4, `item` 6, `inset` 8, `control` 10, `card` / `tile` 12, `sheet` 16,
  `float` 28, `button` / `badge` pill. Use a role, never a stock size.
- **Primitives.** Ink pill `Button` (`data-variant` on the element), filled `Input` (no border at
  rest), `Card` with optional `CardTitle` icon, framed `Table` with no header fill, floating
  `SidePanel`, `Dialog` at 440px, inverse toasts that dismiss on click.
- **Shell.** 240px sidebar on `bg-sidebar`, collapse toggle in the foot, 56px top bar, sticky
  full-bleed page header (`SectionHeader`, `data-page-head`) with a 1px rule.
- **Motion and depth.** `ease-settle`; shadows through `shadow-[var(--shadow-popover|drawer|modal)]`
  or the stock `shadow-sm/md/xl`, which map to elevations.

## 2. Where Recipes departs, on purpose

- **1080px measure.** Content sits on `--content-max` (1080px) unless the page is `wide`. The page
  header bleeds to the edges while its content lines up with the measure (`.page-frame` in
  `shell.css`). Sourcing pages run full width.
- **Autosave, no Save buttons.** The canvas principle stands: a field saves itself. Sourcing's
  forms keep their Save buttons; ours do not.
- **Recipe status words.** `status-draft` / `-testing` / `-approved` / `-archived` and the stock
  levels keep Recipes' own vocabulary, painted with Sourcing's feedback colours (draft and archived
  neutral, testing info, approved success, low stock error, excess warning). Archived is never
  red: it is history, not a fault (0.1.0).
- **`CardTitle` icon is optional.** Sourcing gives every card title an icon; Recipes cards often
  have none, so the prop is optional.
- **Page title size.** Sourcing's live `PageHeader` uses `text-title` (17px) and Recipes follows
  it. Sourcing's `design-system.md` still says `text-page` (28px). The code wins until Sourcing
  settles it.

## 3. Rules that hold everywhere

- **No raw colour.** No hex, `rgb()` or Tailwind palette colour in a component, and no
  `var(--x)` without `hsl()`. Exceptions: `manifest.ts`, `layout.tsx` (theme colour), the tasting
  email route, the Google mark on the login page, `text-white` on photos in the image carousel.
- **No retired names.** The Workforce names (`accent-soft`, `accent-press`, `hairline`, `line`,
  `danger`, `*-subtle`, `muted-deep`, `faded`, `track`, `shadow-pop`, `shadow-card`, `rounded-lg`,
  bare `rounded`, …) are gone.
- **Tabs are `TabRail`, and a tab rail never shows a scrollbar** (Dani, 16 Dec 2026). The rule
  under the tabs is an inset shadow (`shadow-[inset_0_-1px_0_hsl(var(--border))]`), not a
  `border-b` the active tab is pulled over with `-mb-px`: that 1px of overflow made the row
  scroll. A rail too narrow for its tabs still scrolls sideways with `no-scrollbar`. The same
  holds for any sideways strip of chips. Tables keep their scrollbar.
- **Overlays.** `SidePanel` accompanies (create, edit, detail); `Dialog` interrupts (confirm);
  every destructive action confirms.
- **Logo.** `BrandLogo` (`components/brand`) paints with `currentColor`; use `text-foreground`.
  The files in `public/logo/` are `MS-Recipes-{blk,wht}-*` plus `MS-Recipes-appicon.svg`
  (Mission Systems shared drive, App Logos/Recipes, Dec 2026).

## 4. Guards

`npm run test:unit` runs them:

- `components/ui/designLanguage.test.ts`, ported from Sourcing: literal cubic-beziers, uppercase
  in class strings, a hand-sized `CardTitle`, headings off the ladder, hard-coded text sizes,
  corners that are not a role, bare `rounded`, retired colour and shadow names, `var()` without
  `hsl()`, literal white or black, hex in components. Each rule has a frozen backlog that may only
  shrink.
- `components/ui/scrollRows.test.ts`: the tab-rail and sideways-strip scrollbar rule.
