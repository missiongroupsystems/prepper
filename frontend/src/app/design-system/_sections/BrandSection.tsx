/* eslint-disable @next/next/no-img-element -- static SVG lockups shown at their own size */
import { BrandLogo } from '@/components/brand';
import { Section, Subsection } from './primitives';

const LOCKUPS = ['inlinelong', 'inlineshort', 'sidestack', 'stackleft', 'stackcentre', 'icon'] as const;
const TONES = [
  { tone: 'blk', tile: 'light' },
  { tone: 'wht', tile: 'dark' },
] as const;

export function BrandSection() {
  return (
    <Section title="Branding">
      <Subsection title="BrandLogo — inherits currentColor; paint with text-foreground">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-5 light rounded-card border border-border bg-card p-6">
            <BrandLogo variant="full" className="h-8 w-auto self-start text-foreground" />
            <BrandLogo variant="short" className="h-8 w-auto self-start text-foreground" />
            <BrandLogo variant="mark" className="size-10 text-foreground" />
          </div>
          <div className="flex flex-col gap-5 dark rounded-card border border-border bg-card p-6">
            <BrandLogo variant="full" className="h-8 w-auto self-start text-foreground" />
            <BrandLogo variant="short" className="h-8 w-auto self-start text-foreground" />
            <BrandLogo variant="mark" className="size-10 text-foreground" />
          </div>
        </div>
        <p className="mt-3 font-mono text-xs text-muted-foreground">
          {'<BrandLogo variant="full" | "short" | "mark" className="h-6 w-auto text-foreground" />'}
        </p>
      </Subsection>

      <Subsection title="Lockup files — public/logo/MS-Recipes-{blk,wht}-*.svg">
        {TONES.map(({ tone, tile }) => (
          <div key={tone} className="mb-4 grid grid-cols-2 gap-4 md:grid-cols-3">
            {LOCKUPS.map((name) => (
              <figure key={name} className={`flex flex-col gap-2 rounded-card border border-border ${tile} bg-card p-4`}>
                <div className="flex h-20 items-center justify-center">
                  <img src={`/logo/MS-Recipes-${tone}-${name}.svg`} alt={`Mission Recipes ${name} lockup`} className="max-h-20 max-w-full" />
                </div>
                <figcaption className="font-mono text-xs text-muted-foreground">{tone}-{name}</figcaption>
              </figure>
            ))}
          </div>
        ))}
        <p className="mt-3 text-xs text-muted-foreground">
          The files carry a fixed fill: blk on a light tile, wht on a dark one. In the UI, use
          BrandLogo. The favicon is MS-Recipes-blk-favicon.svg; apple-icon and the PWA icons come
          from MS-Recipes-appicon.svg; the tasting email uses MS-Recipes-blk-inlinelong.png.
        </p>
      </Subsection>
    </Section>
  );
}
