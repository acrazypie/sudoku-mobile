// The app icon: a pencil writing on a sudoku grid that lies flat in
// perspective (approved in docs/mockups/redesign/icon-pencil.png).
// One 512-unit SVG per theme; `background: false` leaves only the drawing,
// for the Android adaptive foreground and the splash screens.
// Used by scripts/make-assets.mjs and docs/mockups/redesign/src/make-icon.mjs.

export const THEMES = {
  dark: {
    bg1: '#26262a', bg2: '#141416',
    tile: '#8fa8ff', tileTop: '#c9d5ff',
    body: ['#a9bcff', '#7f97ee', '#5a72cf'], wood: '#e9dcc8', woodShade: '#cbb99e', lead: '#1c2240',
    band: '#e4e8f4', bandShade: '#b9c0d6', cap: '#3a4b8f', capShade: '#2b386e',
    spark: '#f5b73b', glow: '#f5b73b',
  },
  light: {
    bg1: '#ffffff', bg2: '#eceae4',
    tile: '#5f7fc4', tileTop: '#a9bde8',
    body: ['#7f9fd6', '#5a7cbd', '#3f5c9c'], wood: '#f1e6d4', woodShade: '#d6c4a6', lead: '#1d2747',
    band: '#eef1f8', bandShade: '#c3cadc', cap: '#2f4677', capShade: '#22345c',
    spark: '#f0a23a', glow: '#f7b25a',
  },
};

export function iconSvg(t, { background = true } = {}) {
  const c = THEMES[t];
  // one grid lying flat, seen in perspective: 4 × 4 cells whose column lines
  // converge toward the back and whose rows get deeper toward the viewer.
  // Row boundaries come from a pinhole projection of evenly spaced lines.
  const N = 4;
  const rows = [{ op: 0.3 }, { op: 0.5 }, { op: 0.72 }, { op: 0.92 }];
  const far = 3.2, near = 1.6; // distance of the back and front edges
  const yTop = 276, yBot = 420, halfFront = 150;
  const z = (v) => far + (near - far) * v; // v: 0 back → 1 front
  const yOf = (v) => {
    const s = (1 / z(v) - 1 / far) / (1 / near - 1 / far);
    return yTop + (yBot - yTop) * s;
  };
  const hwOf = (v) => (halfFront * near) / z(v);
  const pt = (u, v) => [256 + (u - 0.5) * 2 * hwOf(v), yOf(v)];
  const gap = 0.08; // gap between cells, in cell units
  const R = 0.26; // corner rounding, as a share of each edge
  const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const f = (p) => p.map((n) => n.toFixed(1)).join(' ');
  // a quad with rounded corners: straight edges, a curve through each corner
  const roundQuad = (q) => {
    let d = `M${f(lerp(q[0], q[1], R))}`;
    for (let i = 0; i < 4; i++) {
      const a = q[i], b = q[(i + 1) % 4], c = q[(i + 2) % 4];
      d += `L${f(lerp(a, b, 1 - R))}Q${f(b)} ${f(lerp(b, c, R))}`;
    }
    return d + 'Z';
  };
  let grid = '';
  for (let r = 0; r < N; r++) {
    for (let k = 0; k < N; k++) {
      const u0 = (k + gap) / N, u1 = (k + 1 - gap) / N;
      const v0 = (r + gap) / N, v1 = (r + 1 - gap) / N;
      grid += `<path d="${roundQuad([pt(u0, v0), pt(u1, v0), pt(u1, v1), pt(u0, v1)])}" fill="url(#tile${r})"/>`;
    }
  }
  // pencil drawn along +x from its tip, then rotated into place
  const half = 30;
  const pencil = `
    <g transform="translate(232 300) rotate(-42)">
      <ellipse cx="6" cy="16" rx="150" ry="10" fill="#000" opacity="${t === 'dark' ? 0.35 : 0.12}" filter="url(#soft)"/>
      <path d="M0 0 L64 ${-half} L64 ${half} Z" fill="${c.wood}"/>
      <path d="M0 0 L64 ${half * 0.33} L64 ${half} Z" fill="${c.woodShade}"/>
      <path d="M0 0 L20 ${-half * 0.31} L20 ${half * 0.31} Z" fill="${c.lead}"/>
      <path d="M64 ${-half} h178 v${half * 0.66} h-178 z" fill="${c.body[0]}"/>
      <path d="M64 ${-half * 0.34} h178 v${half * 0.68} h-178 z" fill="${c.body[1]}"/>
      <path d="M64 ${half * 0.34} h178 v${half * 0.66} h-178 z" fill="${c.body[2]}"/>
      <path d="M64 ${-half} q-10 ${half * 0.34} -10 ${half * 0.34}" fill="none"/>
      <rect x="242" y="${-half}" width="24" height="${2 * half}" fill="${c.band}"/>
      <rect x="242" y="${half * 0.34}" width="24" height="${half * 0.66}" fill="${c.bandShade}"/>
      <path d="M266 ${-half} h22 a18 18 0 0 1 18 18 v${2 * half - 36} a18 18 0 0 1 -18 18 h-22 z" fill="${c.cap}"/>
      <path d="M266 ${half * 0.34} h40 v${half * 0.66 - 18} a18 18 0 0 1 -18 18 h-22 z" fill="${c.capShade}"/>
    </g>`;
  const sparks = `
    <g stroke="${c.spark}" stroke-width="9" stroke-linecap="round">
      <path d="M176 246 l18 18"/>
      <path d="M292 300 l20 -12"/>
      <path d="M236 228 v20" opacity=".7"/>
    </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.bg1}"/><stop offset="1" stop-color="${c.bg2}"/></linearGradient>
    ${rows.map((r, i) => `<linearGradient id="tile${i}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${i === 0 ? c.tileTop : c.tile}" stop-opacity="${r.op * 0.8}"/><stop offset="1" stop-color="${c.tile}" stop-opacity="${r.op}"/></linearGradient>`).join('')}
    <radialGradient id="glow"><stop offset="0" stop-color="${c.glow}" stop-opacity=".55"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient>
    <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="8"/></filter>
    <filter id="blur" x="-20%" y="-50%" width="140%" height="200%"><feGaussianBlur stdDeviation="5"/></filter>
  </defs>
  ${background ? '<rect width="512" height="512" fill="url(#bg)"/>' : ''}
  <g filter="url(#blur)" opacity=".55">${grid}</g>
  ${grid}
  <ellipse cx="236" cy="300" rx="90" ry="34" fill="url(#glow)"/>
  ${sparks}
  ${pencil}
</svg>`;
}

