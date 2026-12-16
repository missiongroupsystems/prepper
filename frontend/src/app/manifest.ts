import type { MetadataRoute } from 'next';

/**
 * Web app manifest — makes Mission Recipes installable. A manifest needs concrete colours, so
 * these literals mirror the light `--background` (white) and `--brand` (ink #0d0d0d) in
 * styles/tokens.css.
 *
 * PNGs for Android's install prompt (it will not take an SVG alone), plus a maskable one —
 * full-bleed ink with the mark inside the 80% safe zone, so a launcher's crop never clips it.
 * icon-512 is the official MS-Recipes-appicon-512.png; icon-192 and the maskable one are
 * rendered from public/logo/MS-Recipes-appicon.svg.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Mission Recipes',
    short_name: 'Recipes',
    description: 'Kitchen-first recipe workspace for chefs and operators',
    start_url: '/',
    display: 'standalone',
    background_color: '#ffffff',
    theme_color: '#0d0d0d',
    icons: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
      { src: '/logo/MS-Recipes-blk-favicon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  };
}
