import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * Design language guard — ported from Mission Sourcing's `design-language-guard.test.ts` and
 * `colour-guard.test.ts` (Dec 2026, when Recipes moved onto Sourcing's design language).
 *
 * The look holds only while colours, sizes, corners and curves come from tokens. Every slip here
 * renders fine and fails nothing else, so this test is the only thing that notices. Each rule is
 * either closed (`allowed: 0`) or a frozen backlog: the count may fall, never rise, and the test
 * also fails if a backlog is overstated, so lower the number in the same change that removes one.
 * Conventions: docs/references/design.md (which points at Sourcing's contract).
 */
const SRC = join(__dirname, '..', '..');
const SOURCE_FILE = /\.(tsx|ts)$/;
const CLASS_STRING = /(['"`])(?:(?!\1)[^\n\\])*\1/g;

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return SOURCE_FILE.test(name) && !name.endsWith('.test.ts') ? [path] : [];
  });
}

const FILES = sourceFiles(SRC).map((path) => ({ path: relative(SRC, path), text: readFileSync(path, 'utf8') }));

interface Rule {
  name: string;
  pattern: RegExp;
  /** 0 = closed. Above 0 = frozen backlog, which may only fall. */
  allowed: number;
  fix: string;
  /** Check class strings only (prose and comments may say the word). */
  inClassStrings?: boolean;
  /** Files where the pattern is the definition or a stated exception, with the reason. */
  exceptIn?: Readonly<Record<string, string>>;
}

const RULES: Rule[] = [
  {
    name: 'literal motion curve',
    pattern: /cubic-bezier\(/,
    allowed: 0,
    fix: 'Use `ease-settle` (globals.css `--ease-settle`), the one movement curve.',
  },
  {
    name: 'uppercase label',
    pattern: /(?<![\w-])uppercase(?![\w-])/,
    inClassStrings: true,
    allowed: 0,
    exceptIn: { 'app/api/send-tasting-invitation/route.ts': 'an email template, not the app' },
    fix: 'Labels are sentence case. Section labels are `text-xs font-medium` in tertiary ink.',
  },
  {
    name: 'card title sized by hand',
    pattern:
      /<CardTitle className="[^"]*\b(?:text-(?:xs|sm|base|lg|xl|2xl|title|title-sm|display)|font-(?:normal|medium|semibold|bold))\b/,
    allowed: 0,
    fix: "CardTitle carries the one title style (17px medium); pass `icon`, don't size or weight it.",
  },
  {
    name: 'heading off the ladder',
    pattern: /<h[1-4]\b[^>]*className="[^"]*\btext-(?:sm|base|lg|xl|2xl|3xl)\b/,
    allowed: 0,
    fix: 'Headings take a role: text-page, text-display, text-title, text-title-sm, or text-xs font-medium.',
  },
  {
    name: 'hard-coded text size',
    pattern: /\btext-\[\d+(?:\.\d+)?px\]/,
    inClassStrings: true,
    // 12.5px has no step on the ladder (the toast description, as in Sourcing).
    allowed: 1,
    fix: 'Use the ladder: text-label, text-figure-xs, text-caption, text-meta, text-row, text-title-sm, text-title, text-display, text-page.',
  },
  {
    name: 'corner that is not a role',
    pattern:
      /(?<![\w-])rounded(?:-(?:t|b|l|r|s|e|tl|tr|bl|br|ss|se|es|ee))?(?:-(?!(?:control|button|card|tile|sheet|badge|inset|item|mark|float|full|none)(?![\w-]))[\w.[\]/]+)?(?![\w-])(?<!rounded)/,
    inClassStrings: true,
    allowed: 0,
    fix: 'Every corner names a role: control, button, card, tile, sheet, badge, inset, item, mark, float, or full / none.',
  },
  {
    name: 'bare rounded',
    pattern: /(?<=["'` ])rounded(?=["'` ])/,
    inClassStrings: true,
    allowed: 0,
    fix: 'A bare `rounded` is a stock size. Name the role (`rounded-mark` for a tiny mark).',
  },
  {
    name: 'retired Recipes colour name',
    pattern:
      /(?<![\w-])(?:text|bg|border(?:-[tblrxy])?|divide|ring|outline|fill|stroke|accent)-(?:tertiary|line|hairline|hairline-strong|danger|danger-subtle|accent-soft|accent-press|muted-deep|faded|placeholder|track|surface-active|control|success-subtle|warning-subtle|info-subtle)(?![\w-])/,
    inClassStrings: true,
    allowed: 0,
    // `accent` itself is allowed: in Sourcing it is the HOVER surface (`hover:bg-accent`), not the brand.
    fix: 'Sourcing names: text-ink-tertiary, border-border, text-error, bg-error-tint, bg-primary (brand), bg-brand-tint, bg-control-off, …',
  },
  {
    name: 'retired shadow name',
    pattern: /(?<![\w-])shadow-(?:pop|card|raised|elevation-\d)(?![\w-])/,
    inClassStrings: true,
    allowed: 0,
    fix: 'Resting: shadow-sm / shadow-md. Floating: shadow-[var(--shadow-popover)], -drawer or -modal.',
  },
  {
    name: 'colour token read without hsl()',
    // Tokens are HSL triplets; `var(--ink)` alone is not a colour. Full-colour tokens are fine.
    pattern:
      /(?<!hsl\()var\(--(?!color-|status-|shadow-|dur-|shell-|content-|radius-|ease-|font-|toast-border|page-)[a-z-]+\)/,
    inClassStrings: true,
    allowed: 0,
    fix: 'Wrap it: `hsl(var(--border))`, or use the utility (`border-border`).',
  },
  {
    name: 'literal white or black utility',
    pattern: /(?<![\w-])(?:text|bg|border|fill|stroke)-(?:white|black)(?![\w-])/,
    inClassStrings: true,
    allowed: 0,
    exceptIn: { 'components/recipe/RecipeImageCarousel.tsx': 'controls drawn over a photo, white in both themes' },
    fix: 'Use a token: text-foreground, bg-background, text-primary-foreground, …',
  },
  {
    name: 'hex colour in a component',
    pattern: /(?<![\w&])#[0-9a-fA-F]{3}(?:[0-9a-fA-F]{3})?(?:[0-9a-fA-F]{2})?\b/,
    allowed: 0,
    exceptIn: {
      'app/manifest.ts': 'a manifest needs literal colours',
      'app/layout.tsx': 'the browser theme colour needs literals',
      'app/api/send-tasting-invitation/route.ts': 'an email template, rendered outside the app',
      'app/login/page.tsx': "Google's own logo colours",
    },
    fix: 'Colours live in styles/tokens.css. Use a utility or hsl(var(--token)).',
  },
];

function hits(rule: Rule): string[] {
  const global = new RegExp(rule.pattern.source, 'g');
  return FILES.filter(({ path }) => !rule.exceptIn?.[path]).flatMap(({ path, text }) => {
    const sources = rule.inClassStrings ? (text.match(CLASS_STRING) ?? []) : [text];
    return sources.flatMap((source) => (source.match(global) ?? []).map((m) => `${path}: ${m}`));
  });
}

for (const rule of RULES) {
  test(`${rule.name}: no more than ${rule.allowed}`, () => {
    const found = hits(rule);
    expect(found.length, `${rule.fix}\n${found.join('\n')}`).toBeLessThanOrEqual(rule.allowed);
  });
  if (rule.allowed > 0) {
    test(`${rule.name}: the frozen backlog is not overstated`, () => {
      expect(hits(rule).length, `Lower \`allowed\` to the new count.`).toBe(rule.allowed);
    });
  }
}
