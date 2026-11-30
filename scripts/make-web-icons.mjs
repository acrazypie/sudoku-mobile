// Renders the app icon (scripts/icon.mjs) at the sizes the website uses and
// writes them into a sudoku-game checkout. The web repo has no build step,
// so this runs here and the PNGs are committed there.
//   node scripts/make-web-icons.mjs ../sudoku-game
//
// Home-screen icons (apple-touch, 192, 512): the full icon on white.
// Maskable icons: the same, smaller, so a circular crop keeps the box whole.
// Browser-tab favicons (svg, ico, 32): a simplified mark, the box with its
// grid and the blue centre cell, because digits can't be read at 16–32 px;
// the 96 px favicon has room for the full icon.
import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { renderIcon } from './icon.mjs';

const web = resolve(process.argv[2] || '../sudoku-game');
const icons = join(web, 'icons');
const tmp = join(tmpdir(), 'sudoku-web-icons');
await mkdir(tmp, { recursive: true });

const full = await renderIcon({ theme: 'light', size: 1024, file: join(tmp, 'full.png') });
const maskable = await renderIcon({ theme: 'light', size: 1024, share: 0.85, file: join(tmp, 'maskable.png') });
const png = (src, size, file) => sharp(src).resize(size, size).removeAlpha().png().toFile(join(icons, file));

await png(full, 180, 'apple-touch-icon.png');
await png(full, 192, 'icon-192.png');
await png(full, 512, 'icon-512.png');
await png(maskable, 192, 'icon-maskable-192.png');
await png(maskable, 512, 'icon-maskable-512.png');
await png(full, 96, 'favicon-96.png');

// the simplified mark for browser tabs
const FAVICON = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">
  <rect width="32" height="32" rx="7" fill="#ffffff"/>
  <rect x="5.5" y="5.5" width="21" height="21" rx="4" fill="none" stroke="#cfccc5" stroke-width="1.6"/>
  <path d="M12.5 6.6V25.4M19.5 6.6V25.4M6.6 12.5H25.4M6.6 19.5H25.4" stroke="#dcd9d2" stroke-width="1"/>
  <rect x="13.3" y="13.3" width="5.4" height="5.4" rx="1.4" fill="#8fa8ff"/>
</svg>
`;
await writeFile(join(icons, 'favicon.svg'), FAVICON);
const fav32 = await sharp(Buffer.from(FAVICON), { density: 72 * 32 }).resize(32, 32).png().toBuffer();
await writeFile(join(icons, 'favicon-32.png'), fav32);

// favicon.ico: one 32 px PNG inside an ICO container (supported since Vista)
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
const entry = Buffer.alloc(16);
entry.writeUInt8(32, 0); // width
entry.writeUInt8(32, 1); // height
entry.writeUInt8(0, 2); // no palette
entry.writeUInt8(0, 3);
entry.writeUInt16LE(1, 4); // colour planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(fav32.length, 8);
entry.writeUInt32LE(6 + 16, 12); // offset of the PNG
await writeFile(join(icons, 'favicon.ico'), Buffer.concat([header, entry, fav32]));

console.log(`${icons}: apple-touch-icon, icon-192/512, icon-maskable-192/512, favicon.svg/.ico/-32/-96`);
