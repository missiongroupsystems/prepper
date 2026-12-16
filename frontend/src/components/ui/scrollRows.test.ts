import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * A tab rail or a sideways strip of chips never shows a scrollbar under itself (Dani, 16 Dec 2026).
 * Two ways it came back before: a tab underline pulled past its row with `-mb-px` (1px of overflow
 * makes an `overflow-x-auto` row scrollable), and a sideways-scrolling flex row without
 * `no-scrollbar`. Tables are not flex rows, so they keep their scrollbar.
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
const word = (name: string) => new RegExp(`(?<![\\w-])${name}(?![\\w-])`);

test('no tab underline hangs past its row', () => {
  const hung = FILES.flatMap(({ path, text }) =>
    (text.match(CLASS_STRING) ?? [])
      .filter((literal) => word('-mb-px').test(literal) && word('border-b-2').test(literal))
      .map((literal) => `${path}: ${literal}`)
  );
  expect(hung, 'Use TabRail. A -mb-px underline overflows a scrolling row and draws a scrollbar.').toEqual([]);
});

test('a sideways-scrolling row hides its scrollbar', () => {
  const bare = FILES.flatMap(({ path, text }) =>
    (text.match(CLASS_STRING) ?? [])
      .filter(
        (literal) => word('flex').test(literal) && word('overflow-x-auto').test(literal) && !word('no-scrollbar').test(literal)
      )
      .map((literal) => `${path}: ${literal}`)
  );
  expect(bare, 'Add `no-scrollbar` (globals.css) to the row, or use TabRail for tabs.').toEqual([]);
});
