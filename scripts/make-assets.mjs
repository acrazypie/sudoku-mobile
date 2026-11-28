// Builds the source images in assets/ that `npx capacitor-assets generate`
// turns into every iOS/Android icon and splash size, and the Android 12+
// splash icon. Everything is drawn by scripts/icon.mjs (the pencil on a
// grid), so icon, adaptive icon and splash always match.
// Run: npm run assets
import sharp from 'sharp';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { iconSvg, THEMES } from './icon.mjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'assets');
const res = join(root, 'android/app/src/main/res');
await mkdir(out, { recursive: true });

// the app's backgrounds (native/app.css): dark grey and warm paper
const BG = { dark: '#1b1b1b', light: '#f0eee8' };

// renders a 512-unit SVG to `size` px
const png = (svg, size) => sharp(Buffer.from(svg), { density: (72 * size) / 512 }).resize(size, size).png();

// the drawing scaled into a square canvas of `size` px on `bg` (or transparent)
async function placed(theme, size, share, bg) {
  const d = Math.round(size * share);
  const mark = await png(iconSvg(theme, { background: false }), d).toBuffer();
  return sharp({ create: { width: size, height: size, channels: 4, background: bg || { r: 0, g: 0, b: 0, alpha: 0 } } })
    .composite([{ input: mark, left: Math.round((size - d) / 2), top: Math.round((size - d) / 2) }])
    .png();
}

// iOS + legacy Android: the full icon, dark tile
await png(iconSvg('dark'), 1024).toFile(join(out, 'icon-only.png'));

// Android adaptive: the tile's gradient behind, the drawing in front;
// capacitor-assets insets the foreground by 16.7%, so it matches icon-only
const c = THEMES.dark;
await png(
  `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient></defs><rect width="512" height="512" fill="url(#g)"/></svg>`,
  1024,
).toFile(join(out, 'icon-background.png'));
await png(iconSvg('dark', { background: false }), 1024).toFile(join(out, 'icon-foreground.png'));

// Splash (iOS and Android before 12): the drawing on the app background,
// about a third of the short side of the largest iPad
await (await placed('light', 2732, 0.34, BG.light)).toFile(join(out, 'splash.png'));
await (await placed('dark', 2732, 0.34, BG.dark)).toFile(join(out, 'splash-dark.png'));

// Android 12+ splash icon: 288 dp with the content inside a 192 dp circle,
// as an xxhdpi bitmap (864 px); Android scales it for other densities
for (const [theme, dir] of [['light', 'drawable-xxhdpi'], ['dark', 'drawable-night-xxhdpi']]) {
  await mkdir(join(res, dir), { recursive: true });
  await (await placed(theme, 864, 0.72)).toFile(join(res, dir, 'splash_mark.png'));
}
// the old vector marks would shadow the bitmaps
await rm(join(res, 'drawable/splash_mark.xml'), { force: true });
await rm(join(res, 'drawable-night/splash_mark.xml'), { force: true });

// splash and launcher background colours
const color = (name, hex) => `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="${name}">${hex.toUpperCase()}</color>\n</resources>\n`;
await writeFile(join(res, 'values/splash_colors.xml'), color('splash_background', BG.light));
await writeFile(join(res, 'values-night/splash_colors.xml'), color('splash_background', BG.dark));

console.log('assets/: icon-only, icon-foreground, icon-background, splash, splash-dark; android splash_mark.png');
