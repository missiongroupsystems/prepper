import { Section, Subsection } from './primitives';

const SCALE = [
  { className: 'text-page', label: '28 / page' },
  { className: 'text-display', label: '22 / display' },
  { className: 'text-title', label: '17 / title' },
  { className: 'text-title-sm', label: '15 / title small' },
  { className: 'text-row', label: '13.5 / table row' },
  { className: 'text-meta', label: '13 / body, meta' },
] as const;

export function TypeSection() {
  return (
    <Section title="Typography">
      <Subsection title="Families — Instrument Sans for UI, Geist for headings, Geist Mono for codes">
        <div className="space-y-4">
          <div>
            <p className="font-sans text-display">Instrument Sans — body and UI, 400</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">font-sans · --font-ui-body</p>
          </div>
          <div>
            <p className="font-display text-display font-medium">Geist — headings, 500</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">font-display · --font-ui-headline</p>
          </div>
          <div>
            <p className="font-mono text-meta">SANC22 · POLR-NV · BAR019</p>
            <p className="mt-1 font-mono text-xs text-muted-foreground">font-mono · --font-ui-code — IDs, SKUs, codes only</p>
          </div>
        </div>
      </Subsection>

      <Subsection title="Ladder — Mission Sourcing's roles; headings 500, nothing bolder">
        <div className="space-y-3">
          {SCALE.map(({ className, label }) => (
            <div key={className} className="flex items-baseline gap-4">
              <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">{label}</span>
              <p className={`${className} font-medium text-foreground`}>Braised short rib, celeriac</p>
            </div>
          ))}
          <div className="flex items-baseline gap-4">
            <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">11.5 / caption</span>
            <p className="text-caption text-ink-tertiary">Last edited by Chef Lin, 2 hours ago</p>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">10.5 / label</span>
            <p className="text-label text-ink-tertiary">Per portion</p>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">eyebrow</span>
            <p className="eyebrow">Recipe canvas</p>
          </div>
          <div className="flex items-baseline gap-4">
            <span className="w-32 shrink-0 font-mono text-xs text-muted-foreground">nav-eyebrow</span>
            <p className="nav-eyebrow">Workspace</p>
          </div>
        </div>
      </Subsection>

      <Subsection title="Text tiers">
        <div className="max-w-2xl space-y-2 text-meta">
          <p className="text-foreground">Primary — text-foreground (ink)</p>
          <p className="text-ink-secondary">Secondary — text-ink-secondary</p>
          <p className="text-ink-tertiary">Tertiary — text-ink-tertiary (never essential text)</p>
        </div>
      </Subsection>

      <Subsection title="Tabular numbers — tnum on money and every aligned figure">
        <div className="tnum w-32 text-right text-foreground">
          <p>$1,184.00</p>
          <p>$62,480.00</p>
          <p>$7.15</p>
        </div>
      </Subsection>
    </Section>
  );
}
