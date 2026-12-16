import type { Metadata, Viewport } from 'next';
import { Geist, Geist_Mono, Instrument_Sans } from 'next/font/google';
import { Providers } from '@/lib/providers';
import { AppShell } from '@/components/app';
import { SIDEBAR_BOOT_SCRIPT } from '@/components/app/sidebar-mode';
import { envMetadataTitle, readAppEnv, readBuild } from '@/components/env-badge/env';
import { THEME_BOOT_SCRIPT } from '@/lib/theme';
import './globals.css';

// Mission Systems design language (as Mission Sourcing): Instrument Sans for text, Geist for
// headings, Geist Mono for codes and figures. next/font self-hosts them at build time and sets
// the `--font-ui-*` variables the token seam reads (styles/tokens.css).
// Icons come from the file conventions: app/icon.svg, app/favicon.ico, app/apple-icon.png,
// app/manifest.ts.
const uiBody = Instrument_Sans({ variable: '--font-ui-body', subsets: ['latin'], weight: 'variable', display: 'swap' });
const uiHeadline = Geist({ variable: '--font-ui-headline', subsets: ['latin'], weight: 'variable', display: 'swap' });
const uiCode = Geist_Mono({ variable: '--font-ui-code', subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap' });

export const metadata: Metadata = {
  title: envMetadataTitle('Mission Recipes', readAppEnv()),
  description: 'Kitchen-first recipe workspace for chefs and operators — part of the Mission Systems suite',
  appleWebApp: { title: 'Recipes' },
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#0d0d0d' },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${uiBody.variable} ${uiHeadline.variable} ${uiCode.variable}`}
      suppressHydrationWarning
    >
      <head>
        {/* No-flash boot: stamps `.dark` + color-scheme (lib/theme.ts) and the rail mode
            (`data-sidebar`, components/app/sidebar-mode.ts) before first paint. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT_SCRIPT + SIDEBAR_BOOT_SCRIPT }} />
      </head>
      <body className="antialiased">
        <Providers>
          <AppShell appEnv={readAppEnv()} build={readBuild()}>
            {children}
          </AppShell>
        </Providers>
      </body>
    </html>
  );
}
