// Copies the web game from the `web/` submodule into `www/` for Capacitor.
// Plain Node, no bundler. The web repo stays the single source of truth.
import { cp, rm, mkdir, access } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
// WEB_DIR lets you test an unpublished local checkout of the web repo,
// e.g. WEB_DIR=../sudoku-game npm run sync
const src = process.env.WEB_DIR ? resolve(root, process.env.WEB_DIR) : join(root, 'web');
const out = join(root, 'www');

// Only these go into the app. sw.js, manifest.webmanifest, .github/,
// README.md and LICENSE are intentionally left out.
const INCLUDE = ['index.html', 'css', 'js', 'lang', 'fonts', 'icons'];

try {
  await access(join(src, 'index.html'));
} catch {
  console.error('web/index.html not found. Run: git submodule update --init');
  process.exit(1);
}

await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

for (const entry of INCLUDE) {
  await cp(join(src, entry), join(out, entry), { recursive: true });
}

console.log(`Copied ${INCLUDE.join(', ')} from ${src} → www/`);
