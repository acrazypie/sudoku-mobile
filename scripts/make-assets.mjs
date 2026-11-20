// Builds the source images in assets/ that `npx capacitor-assets generate`
// turns into every iOS/Android icon and splash size.
// Everything is derived from web/icons/icon-square.svg (rendered at 1024px+),
// so the app icon always matches the website's.
// Run: npm run assets
import sharp from 'sharp';
import { readFile, mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets');
await mkdir(out, { recursive: true });

const svg = await readFile(join(root, 'web/icons/icon-square.svg'), 'utf8');

// The 3×3 mark without its background square, with chosen colours.
// Inner content of the SVG = everything after the background <rect>.
const markBody = svg
  .replace(/^[\s\S]*?<rect width="32" height="32"[^>]*\/>/, '')
  .replace(/<\/svg>\s*$/, '');
function mark({ cells, accent }) {
  return markBody.replace('fill="#5c5c66"', `fill="${cells}"`).replace('fill="#6aa8ff"', `fill="${accent}"`);
}

// size: output px; scale: how much of the 32-unit canvas the drawing fills
function svgDoc({ size, bg, body, scale = 1 }) {
  const bgRect = bg ? `<rect width="32" height="32" fill="${bg}"/>` : '';
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 32 32">` +
      bgRect +
      `<g transform="translate(16 16) scale(${scale}) translate(-16 -16)">${body}</g></svg>`,
  );
}
const render = (doc, file) => sharp(doc).png().toFile(join(out, file));

const DARK = { bg: '#0a0a0a', cells: '#5c5c66', accent: '#6aa8ff' };
const LIGHT = { bg: '#fafafa', cells: '#8a8a94', accent: '#2563eb' };

// iOS + legacy Android icon: the website icon as-is, 1024px
await sharp(Buffer.from(svg), { density: 3000 }).resize(1024, 1024).png().toFile(join(out, 'icon-only.png'));

// Android adaptive icon: background layer + foreground mark; it is shrunk into the
// safe zone by capacitor-assets' 16.7% inset, so it matches icon-only.png
await render(svgDoc({ size: 1024, bg: DARK.bg, body: '' }), 'icon-background.png');
await render(svgDoc({ size: 1024, body: mark(DARK) }), 'icon-foreground.png');

// Splash: grid mark centred on the theme background (2732px, the largest iPad).
// The mark is ~18% of the short side so it stays modest on phones.
await render(svgDoc({ size: 2732, bg: LIGHT.bg, body: mark(LIGHT), scale: 0.3 }), 'splash.png');
await render(svgDoc({ size: 2732, bg: DARK.bg, body: mark(DARK), scale: 0.3 }), 'splash-dark.png');

console.log('assets/: icon-only, icon-foreground, icon-background, splash, splash-dark');
