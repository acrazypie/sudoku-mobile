// Icon redo: new Sudoku icon directions in the family's current icon style
// (flat, soft colour on white: Slate's pencil and squares, Color's 3×3 tiles,
// Palette's multicolour "P"). Sudoku's own motif is the numbers, so every
// direction is built from digits, not a pencil (Slate) or plain tiles (Color).
// Writes docs/mockups/icon-v2/:
//   directions.png  each direction big, then at 96/64/48 px
//   family.png      each direction on a home-screen row with the other apps
//
//   node docs/mockups/icon-v2/src/make.mjs
// Rendered with headless Chrome (for Syne); see CHROME below.
import sharp from 'sharp';
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import { iconSvg as currentSvg } from '../../redesign/src/pencil-icon.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, '..');
const root = join(here, '../../../..');
const build = join(tmpdir(), 'sudoku-icon-v2');
const CHROME =
  process.env.CHROME ||
  join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const SYNE = join(root, 'web/fonts/syne-latin-700-normal.woff2');

// periwinkle, light to deep (the app's accent family)
const RAMP = ['#c9d6ff', '#b3c4ff', '#9db2ff', '#8fa8ff', '#7d93f0', '#6b7fe0', '#5a6cd0', '#4a5bbd', '#3f4fae'];
const LINE = '#e3e1dc';

const DIRECTIONS = {
  // D: the nine digits in a 3×3, light to deep: Color's gradient, but numbers
  D: () => {
    let g = '';
    for (let i = 0; i < 9; i++) {
      const x = 156 + (i % 3) * 100, y = 196 + Math.floor(i / 3) * 100;
      g += `<text x="${x}" y="${y}" fill="${RAMP[i]}">${i + 1}</text>`;
    }
    return `<g font-family="Syne" font-weight="700" font-size="92" text-anchor="middle">${g}</g>`;
  },
  // E: one sudoku box mid-game: hairline grid, three digits, the selected cell in the accent
  E: () => {
    const x0 = 106, s = 100;
    let g = `<rect x="${x0}" y="${x0}" width="300" height="300" rx="40" fill="none" stroke="${LINE}" stroke-width="10"/>`;
    for (let k = 1; k < 3; k++) g += `<path d="M${x0 + k * s} ${x0 + 14}V${x0 + 300 - 14}M${x0 + 14} ${x0 + k * s}H${x0 + 300 - 14}" stroke="${LINE}" stroke-width="6" stroke-linecap="round"/>`;
    g += `<rect x="${x0 + s + 12}" y="${x0 + s + 12}" width="${s - 24}" height="${s - 24}" rx="18" fill="${RAMP[3]}"/>`;
    const digits = [[0, 0, '5', RAMP[6]], [2, 0, '3', RAMP[4]], [1, 1, '7', '#ffffff'], [0, 2, '9', RAMP[2]], [2, 2, '1', RAMP[7]]];
    g += `<g font-family="Syne" font-weight="700" font-size="70" text-anchor="middle">${digits.map(([c, r, d, f]) => `<text x="${x0 + c * s + s / 2}" y="${x0 + r * s + s / 2 + 25}" fill="${f}">${d}</text>`).join('')}</g>`;
    return g;
  },
  // F: one big digit as a monogram (as Palette's "P"), with a faint 3×3 behind it
  F: () => {
    let g = '';
    for (let k = 1; k < 3; k++) g += `<path d="M${96 + k * 107} 96V416M96 ${96 + k * 107}H416" stroke="${LINE}" stroke-width="8" stroke-linecap="round"/>`;
    return `${g}<defs><linearGradient id="gF" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${RAMP[1]}"/><stop offset="1" stop-color="${RAMP[8]}"/></linearGradient></defs>
      <text x="256" y="372" text-anchor="middle" font-family="Syne" font-weight="700" font-size="340" fill="url(#gF)">9</text>`;
  },
};

const html = (body) => `<!doctype html><html><head><style>@font-face{font-family:Syne;src:url(file://${SYNE});font-weight:700}body{margin:0}</style></head><body>${body}</body></html>`;
const tileSvg = (name) => `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512"><rect width="512" height="512" fill="#ffffff"/>${DIRECTIONS[name]()}</svg>`;

async function render(svg, name) {
  const f = join(build, `${name}.html`);
  await writeFile(f, html(svg));
  const png = join(build, `${name}.png`);
  execFileSync(CHROME, ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--window-size=512,512', '--virtual-time-budget=2000', `--screenshot=${png}`, `file://${f}`], { stdio: 'ignore' });
  return png;
}
const mask = (size) => Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.225}" fill="#fff"/></svg>`);
const tile = (src, size) => sharp(src).resize(size, size).composite([{ input: mask(size), blend: 'dest-in' }]).png().toBuffer();
const label = (w, h, items) => Buffer.from(`<svg width="${w}" height="${h}">${items.map(([x, y, t, size = 22, fill = '#9a9aa2']) => `<text x="${x}" y="${y}" font-family="Noto Sans" font-size="${size}" fill="${fill}">${t}</text>`).join('')}</svg>`);

await rm(build, { recursive: true, force: true });
await mkdir(build, { recursive: true });
const rows = [
  ['Current', await render(currentSvg('light'), 'current')],
  ['D · Nine digits', await render(tileSvg('D'), 'D')],
  ['E · One box', await render(tileSvg('E'), 'E')],
  ['F · Big 9', await render(tileSvg('F'), 'F')],
];

// directions.png
const big = 240, pad = 36, rowH = big + 2 * pad;
const W = 280 + big + pad + 3 * (96 + 28) + pad;
const layers = [], texts = [];
for (const [i, [name, png]] of rows.entries()) {
  const y = pad + i * rowH;
  texts.push([pad, y + big / 2 + 8, name, 28, '#efefef']);
  let x = 280;
  layers.push({ input: await tile(png, big), left: x, top: y });
  x += big + pad;
  for (const s of [96, 64, 48]) {
    layers.push({ input: await tile(png, s), left: x, top: y + (big - s) / 2 });
    x += s + 28;
  }
}
const H = pad + rows.length * rowH;
await sharp({ create: { width: W, height: H, channels: 3, background: '#2a2a2c' } })
  .composite([{ input: label(W, H, texts), left: 0, top: 0 }, ...layers])
  .png()
  .toFile(join(out, 'directions.png'));

// family.png
const fam = [
  ['Slate', join(root, '../slate-app/assets/icon-only.png')],
  ['Color', join(root, '../color-app/assets/icon-only.png')],
  ['Palette', join(root, '../colorPalette-app/assets/icon-only.png')],
];
const s = 120, gap = 44;
const fw = 4 * (s + gap) + gap + 60;
const famLayers = [], famTexts = [];
for (const [i, [name, png]] of rows.entries()) {
  const y = gap + i * (s + 72);
  const items = [[name.replace(/^\w · /, ''), await tile(png, s)], ...(await Promise.all(fam.map(async ([n, f]) => [n, await tile(f, s)])))];
  items.forEach(([n, buf], j) => {
    famLayers.push({ input: buf, left: gap + j * (s + gap), top: y });
    famTexts.push([gap + j * (s + gap), y + s + 28, n, 18]);
  });
}
const fh = gap + rows.length * (s + 72);
await sharp({ create: { width: fw, height: fh, channels: 3, background: '#0e0e10' } })
  .composite([{ input: label(fw, fh, famTexts), left: 0, top: 0 }, ...famLayers])
  .png()
  .toFile(join(out, 'family.png'));
console.log('docs/mockups/icon-v2: directions.png, family.png');
