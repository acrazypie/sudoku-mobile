// Launcher icons for debug builds ("Sudoku dev", com.egenesio.sudoku.dev):
// the store icons with the periwinkle turned green, so the two apps can't be
// mixed up on a phone. Whites and greys have no hue, so only the blue moves.
// Writes android/app/src/debug/res/mipmap-*/ (debug builds only).
//   node scripts/make-dev-icons.mjs   (after npm run assets)
import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const from = join(root, 'android/app/src/main/res');
const to = join(root, 'android/app/src/debug/res');
const HUE = -130; // periwinkle to green (sharp turns hue in its own space)

for (const dpi of ['mdpi', 'hdpi', 'xhdpi', 'xxhdpi', 'xxxhdpi']) {
  await mkdir(join(to, `mipmap-${dpi}`), { recursive: true });
  for (const name of ['ic_launcher', 'ic_launcher_round', 'ic_launcher_foreground']) {
    const file = `mipmap-${dpi}/${name}.png`;
    await sharp(join(from, file)).modulate({ hue: HUE }).png().toFile(join(to, file));
  }
}
console.log('android/app/src/debug/res/mipmap-*: green dev icons');
