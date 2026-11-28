// App icon mockup: a pencil writing on a sudoku grid that fades into the
// distance (from the reference the owner picked), redrawn as vector in the
// app's colours. Writes docs/mockups/redesign/icon-pencil.png: dark and light
// tiles, the Android round and squircle masks, an iOS rounded square, and
// small sizes to check it still reads at launcher size.
//
//   node docs/mockups/redesign/src/make-icon.mjs
import { mkdir, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import sharp from 'sharp';
import { iconSvg } from '../../../../scripts/icon.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const outDir = join(here, '..');
const build = join(tmpdir(), 'sudoku-icon-mockup');
const CHROME =
  process.env.CHROME ||
  join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');

async function render(svg, name) {
  const f = join(build, `${name}.html`);
  await writeFile(f, `<!doctype html><html><head><style>body{margin:0}</style></head><body>${svg}</body></html>`);
  const png = join(build, `${name}.png`);
  execFileSync(CHROME, ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=512,512', '--virtual-time-budget=2000', `--screenshot=${png}`, `file://${f}`], { stdio: 'ignore' });
  return png;
}
const masks = {
  ios: (s) => `<rect width="${s}" height="${s}" rx="${s * 0.225}" fill="#fff"/>`,
  circle: (s) => `<circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}" fill="#fff"/>`,
  squircle: (s) => `<rect width="${s}" height="${s}" rx="${s * 0.36}" fill="#fff"/>`,
};
async function masked(png, shape, size) {
  const m = Buffer.from(`<svg width="${size}" height="${size}">${masks[shape](size)}</svg>`);
  return sharp(png).resize(size, size).composite([{ input: m, blend: 'dest-in' }]).png().toBuffer();
}

await mkdir(build, { recursive: true });
const pngs = { dark: await render(iconSvg('dark'), 'dark'), light: await render(iconSvg('light'), 'light') };
await writeFile(join(build, 'dark.svg'), iconSvg('dark'));

// sheet: per theme one row: big iOS tile, Android circle, Android squircle, then 96/64/48 px
const pad = 40, big = 300, mid = 200;
const smalls = [96, 64, 48];
const layers = [];
const rowH = big + pad;
const backgrounds = { dark: '#0e0e10', light: '#dcd9d2' };
const width = pad + big + pad + mid + pad + mid + pad + smalls.reduce((a, b) => a + b + 28, 0) + pad;
const height = pad + 2 * rowH + 30;
const rowsSvg = [];
for (const [ri, t] of ['dark', 'light'].entries()) {
  const y = pad + ri * rowH;
  rowsSvg.push(`<rect x="0" y="${y - pad / 2}" width="${width}" height="${rowH}" fill="${backgrounds[t]}"/>`);
  let x = pad;
  layers.push({ input: await masked(pngs[t], 'ios', big), left: x, top: y });
  x += big + pad;
  layers.push({ input: await masked(pngs[t], 'circle', mid), left: x, top: y + (big - mid) / 2 });
  x += mid + pad;
  layers.push({ input: await masked(pngs[t], 'squircle', mid), left: x, top: y + (big - mid) / 2 });
  x += mid + pad;
  for (const s of smalls) {
    layers.push({ input: await masked(pngs[t], 'ios', s), left: x, top: y + (big - s) / 2 });
    x += s + 28;
  }
}
const bgSvg = Buffer.from(`<svg width="${width}" height="${height}"><rect width="${width}" height="${height}" fill="#0e0e10"/>${rowsSvg.join('')}<text x="${pad}" y="${height - 12}" font-family="Noto Sans" font-size="18" fill="#9a9aa2">iOS · Android round · Android squircle · 96 / 64 / 48 px   —   top: dark theme, bottom: light theme</text></svg>`);
await sharp(bgSvg).composite(layers).png().toFile(join(outDir, 'icon-pencil.png'));
console.log('docs/mockups/redesign/icon-pencil.png');
