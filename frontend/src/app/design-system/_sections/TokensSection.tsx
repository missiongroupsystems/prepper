import { Section, Subsection, SwatchGrid, TokenSwatch } from './primitives';

type Swatch = { token: string; label: string; utility: string };

const SURFACES: Swatch[] = [
  { token: '--background', label: 'Canvas', utility: 'bg-background' },
  { token: '--card', label: 'Panel / card', utility: 'bg-card' },
  { token: '--surface-sunken', label: 'Sunken', utility: 'bg-surface-sunken' },
  { token: '--surface-hover', label: 'Hover · filled field', utility: 'bg-surface-hover · bg-accent' },
  { token: '--surface-selected', label: 'Selected', utility: 'bg-surface-selected' },
  { token: '--sidebar', label: 'Sidebar', utility: 'bg-sidebar' },
];

const TEXT: Swatch[] = [
  { token: '--ink', label: 'Ink', utility: 'text-foreground · text-ink' },
  { token: '--ink-secondary', label: 'Secondary', utility: 'text-ink-secondary · text-muted-foreground' },
  { token: '--ink-tertiary', label: 'Tertiary', utility: 'text-ink-tertiary' },
];

const LINES_AND_BRAND: Swatch[] = [
  { token: '--border', label: 'Border', utility: 'border-border' },
  { token: '--border-strong', label: 'Border strong', utility: 'border-border-strong' },
  { token: '--brand', label: 'Brand (ink)', utility: 'bg-primary · bg-brand' },
  { token: '--brand-strong', label: 'Brand strong', utility: 'bg-brand-strong' },
  { token: '--brand-tint', label: 'Brand tint', utility: 'bg-brand-tint' },
  { token: '--control-off', label: 'Control off', utility: 'bg-control-off' },
  { token: '--ring', label: 'Focus ring', utility: 'ring-ring' },
];

const SEMANTIC = ['success', 'warning', 'info', 'error'] as const;

const STATUS = [
  { className: 'status-draft', label: 'Draft' },
  { className: 'status-pending', label: 'Pending' },
  { className: 'status-settled', label: 'Settled' },
  { className: 'status-attention', label: 'Attention' },
  { className: 'status-blocked', label: 'Blocked' },
  { className: 'status-alt', label: 'Alt' },
] as const;

const RADII = [
  { utility: 'rounded-mark', size: '4px' },
  { utility: 'rounded-item', size: '6px' },
  { utility: 'rounded-inset', size: '8px' },
  { utility: 'rounded-control', size: '10px' },
  { utility: 'rounded-card', size: '12px' },
  { utility: 'rounded-sheet', size: '16px' },
  { utility: 'rounded-full', size: 'pill' },
] as const;

function SwatchList({ items }: { items: Swatch[] }) {
  return (
    <SwatchGrid>
      {items.map((s) => (
        <TokenSwatch key={s.token} {...s} />
      ))}
    </SwatchGrid>
  );
}

export function TokensSection() {
  return (
    <Section title="Colour and shape tokens">
      <Subsection title="Surfaces">
        <SwatchList items={SURFACES} />
      </Subsection>

      <Subsection title="Text">
        <SwatchList items={TEXT} />
      </Subsection>

      <Subsection title="Lines and brand — monochrome ink; colour is kept for state">
        <SwatchList items={LINES_AND_BRAND} />
      </Subsection>

      <Subsection title="Semantic — never signal state with colour alone">
        <SwatchGrid>
          {SEMANTIC.map((name) => (
            <div key={name} className="flex flex-col gap-2">
              <TokenSwatch token={`--${name}`} label={name} utility={`text-${name}`} />
              <TokenSwatch token={`--${name}-tint`} label={`${name} tint`} utility={`bg-${name}-tint`} />
            </div>
          ))}
        </SwatchGrid>
      </Subsection>

      <Subsection title="Tier-2 status — utility status-* sets the tint and text pair">
        <div className="flex flex-wrap gap-3">
          {STATUS.map(({ className, label }) => (
            <span
              key={className}
              className={`${className} inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium`}
            >
              {label}
            </span>
          ))}
        </div>
      </Subsection>

      <Subsection title="Domain status pills">
        <div className="flex flex-wrap gap-3">
          <span className="status-draft">Draft</span>
          <span className="status-testing">Testing</span>
          <span className="status-approved">Approved</span>
          <span className="status-archived">Archived</span>
          <span className="status-active">Active</span>
          <span className="status-inactive">Inactive</span>
          <span className="status-optimal">Optimal</span>
          <span className="status-low">Low stock</span>
          <span className="status-excess">Excess</span>
        </div>
      </Subsection>

      <Subsection title="Radius roles — fields 10, cards 12, floating panels 16, buttons and badges pill">
        <div className="flex flex-wrap gap-6">
          {RADII.map(({ utility, size }) => (
            <div key={utility} className="flex flex-col items-center gap-2">
              <div className={`size-16 border border-border bg-surface-sunken ${utility}`} />
              <span className="font-mono text-xs text-muted-foreground">{utility}</span>
              <span className="text-xs text-ink-tertiary tnum">{size}</span>
            </div>
          ))}
        </div>
      </Subsection>
    </Section>
  );
}
