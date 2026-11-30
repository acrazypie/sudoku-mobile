// Redesign mockups: Sudoku in the family style of Slate, Color and Palette
// (Slate's neutrals, one fixed accent from Slate's ten, system font for the
// interface, Syne for titles and numbers, hairline icon language).
// Writes one HTML artboard per screen (390 × 844), renders each to PNG with
// headless Chrome and builds an overview strip per platform.
//
//   node docs/mockups/redesign/src/make.mjs
//
// Same screens and features as the app today: nothing new is designed here.
// Fonts: Syne from web/fonts; Noto Sans stands in for Roboto (Android) and
// Adwaita Sans for SF Pro (iOS) on this Linux box.
import { mkdir, writeFile, rm } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir, tmpdir } from 'node:os';
import sharp from 'sharp';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '../../../..');
// SET=websync renders the proposal for the web game's newer home (New game
// pill + "Select difficulty" card) into docs/mockups/websync instead
const SET = process.env.SET || 'redesign';
const outDir = SET === 'websync' ? join(here, '../../websync') : join(here, '..');
const build = join(tmpdir(), 'sudoku-redesign-mockups');
const fontDir = join(root, 'web/fonts');
const CHROME =
  process.env.CHROME ||
  join(homedir(), '.cache/ms-playwright/chromium_headless_shell-1255/chrome-headless-shell-linux64/chrome-headless-shell');
const W = 390;
const H = 844;

// ─── sample game ─────────────────────────────────────────────────────────
const SOL = [
  '534678912', '672195348', '198342567', '859761423', '426853791',
  '713924856', '961537284', '287419635', '345286179',
].join('');
// g = given, u = placed by the player, . = empty, x = wrong (shows 2 instead)
const MASK = [
  'gg..g....', 'g..ggg...', '.gg....g.', 'g...g...g', 'g..g.g..g',
  'g...g...g', '.g....gg.', '...ggg..g', '....g..gg',
].join('');
const PLAYED = { 2: 'u', 11: 'u', 20: 'u', 30: 'u', 39: 'u', 49: 'u', 57: 'u', 64: 'u', 76: 'x', 31: 'u', 13: 'g' };
const NOTES = { 5: [2, 8], 23: [5, 6], 43: [3, 9], 60: [4, 8] };
const LOCK = 7; // the locked number in the play screen
const SELECTED = 40;

function cells({ lock = LOCK, selected = SELECTED, hint = -1 } = {}) {
  const out = [];
  for (let i = 0; i < 81; i++) {
    let kind = MASK[i] === 'g' ? 'g' : PLAYED[i] || '.';
    let v = kind === '.' ? '' : SOL[i];
    if (kind === 'x') v = '2';
    out.push({ i, kind, v, r: (i / 9) | 0, c: i % 9 });
  }
  return out.map((x) => {
    const cls = ['cell'];
    if (x.kind === 'g') cls.push('given');
    if (x.kind === 'u') cls.push('user');
    if (x.kind === 'x') cls.push('wrong');
    if (x.c % 3 === 2 && x.c < 8) cls.push('br');
    if (x.r % 3 === 2 && x.r < 8) cls.push('bb');
    if (lock && x.v === String(lock)) cls.push('same');
    if (x.i === selected) cls.push('sel');
    if (x.i === hint) cls.push('hint');
    let inner = x.v;
    if (!x.v && NOTES[x.i]) {
      inner = `<span class="notes">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<i>${NOTES[x.i].includes(d) ? d : ''}</i>`).join('')}</span>`;
    }
    return `<div class="${cls.join(' ')}">${inner}</div>`;
  });
}
function left(d) {
  return 9 - cells({ lock: 0 }).filter((h) => !h.includes('wrong') && new RegExp(`>${d}<`).test(h)).length;
}

// ─── icons (24-unit strokes) ─────────────────────────────────────────────
const P = {
  play: 'M5 5h5.5v5.5H5zM13.5 5H19v5.5h-5.5zM5 13.5h5.5V19H5zM13.5 13.5H19V19h-5.5z',
  daily: 'M4 6.5h16v13H4zM4 10.5h16M8.5 4v4M15.5 4v4',
  stats: 'M5 20v-9M12 20V4M19 20v-6',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6ZM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z',
  back: 'M20 12H5M11 5l-7 7 7 7',
  backIos: 'm15 5-7 7 7 7',
  close: 'M6 6l12 12M18 6 6 18',
  pause: 'M9 6v12M15 6v12',
  more: 'M12 5h.01M12 12h.01M12 19h.01',
  undo: 'M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11',
  erase: 'M20 20H8.5L4 15.5a1.5 1.5 0 0 1 0-2.1L13.4 4a1.5 1.5 0 0 1 2.1 0l4.5 4.5a1.5 1.5 0 0 1 0 2.1L11 19.6M9 9l6.5 6.5',
  pencil: 'M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4z',
  bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.6 10.8c.5.4.9 1 .9 1.7V16h5.4v-.5c0-.7.4-1.3.9-1.7A6 6 0 0 0 12 3z',
  help: 'M9.6 9.2a2.5 2.5 0 0 1 4.8 1c0 1.7-2.4 2.2-2.4 3.6M12 17.2h.01M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z',
  plus: 'M12 5v14M5 12h14',
  trophy: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H5a3 3 0 0 0 3 3M16 6h3a3 3 0 0 1-3 3M12 13v4M8.5 20h7M10 17h4',
  flame: 'M12 21a6 6 0 0 0 6-6c0-4-3-6-4-9-1.5 2-2 3.5-2 5-1-1-1.5-2-1.5-3C8 10 6 12 6 15a6 6 0 0 0 6 6Z',
  clock: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 9v4l2.5 2.5M9.5 2.5h5',
  star: 'm12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  chev: 'm9 6 6 6-6 6',
  vib: 'M8 3.5h8v17H8zM4 8v8M20 8v8',
  moon: 'M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z',
  globe: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18',
  coffee: 'M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM16 10h1.5a2.5 2.5 0 0 1 0 5H16M7.5 3.5c0 1 1 1.5 1 2.5M11.5 3.5c0 1 1 1.5 1 2.5',
  refresh: 'M20 11a8 8 0 0 0-14.6-4.5L4 8M4 4v4h4M4 13a8 8 0 0 0 14.6 4.5L20 16M20 20v-4h-4',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 14.8a2.8 2.8 0 1 0 0-5.6 2.8 2.8 0 0 0 0 5.6z',
  same: 'M3.5 3.5h7v7h-7zM13.5 13.5h7v7h-7z',
  dup: 'M8.5 8.5h12v12h-12zM15.5 8.5v-3a2 2 0 0 0-2-2h-8a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h3',
  autocheck: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM8 12.5l2.7 2.7L16.5 9',
  limit: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18ZM12 7.5V13M12 16.5h.01',
  sound: 'M3 12h2l2-6 3 12 3-15 3 15 2-6h3',
  upload: 'M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4',
  download: 'M12 4v11M7.5 10.5 12 15l4.5-4.5M5 15v4a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-4',
  share: 'M12 4v11M7.5 8.5 12 4l4.5 4.5M5 13v6a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-6',
};
const ic = (k, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24"><path d="${P[k]}"/></svg>`;

// ─── chrome ──────────────────────────────────────────────────────────────
function statusBar(p) {
  return p === 'ios'
    ? `<div class="sbar ios"><b>9:41</b><span class="island"></span><span class="sb-r">▴ ◆ ▮</span></div>`
    : `<div class="sbar and"><b>9:41</b><span class="cam"></span><span class="sb-r">▾ ◢ ▮</span></div>`;
}
function tabBar(p, active) {
  const tabs = [['play', 'Play', 'play'], ['daily', 'Daily', 'daily'], ['stats', 'Stats', 'stats'], ['settings', 'Settings', 'gear']];
  const items = tabs.map(([id, label, icon]) => `<div class="tab${id === active ? ' on' : ''}"><span class="tab__i">${ic(icon)}</span><span>${label}</span></div>`).join('');
  return `<nav class="tabbar ${p}">${items}</nav>`;
}
const homeInd = '<div class="homebar"></div>';
const glass = (k) => `<span class="glassbtn">${ic(k)}</span>`;
function playBar(p) {
  return p === 'ios'
    ? `<header class="appbar ios-bar">${glass('backIos')}<span class="ios-title"><b>Hard</b><small>1,240 pts</small></span><span class="ios-end">${glass('pause')}${glass('more')}</span></header>`
    : `<header class="appbar">${ic('back')}<span class="appbar__t">Hard</span><span class="appbar__s">1,240 pts</span><span class="sp"></span>${ic('pause')}${ic('more')}</header>`;
}

// ─── screens ─────────────────────────────────────────────────────────────
const LEVELS = [['Easy', '03:12'], ['Medium', '06:48'], ['Hard', '11:04'], ['Expert', ''], ['Master', ''], ['Extreme', '']];

const screens = {
  '1-home': (p) => `${statusBar(p)}
<main class="page">
  <div class="topright">${p === 'ios' ? `<span class="glassbtn">${ic('help')}</span>` : `<span class="iconbtn">${ic('help')}</span>`}</div>
  <h1 class="hero">Sudoku<span class="acc">.</span></h1>
  <div class="resume">
    <div><p class="eyebrow">Continue</p><p class="resume__lv">Hard</p><p class="resume__meta">04:21 · 38 of 81 · 1 mistake</p></div>
    <span class="fab">${ic('play', 'fill')}</span>
  </div>
  <p class="section">New game</p>
  <div class="list">${LEVELS.map(([n, b], i) => `<div class="row"><span class="idx">0${i + 1}</span><span class="row__n">${n}</span>${b ? `<span class="row__v">best ${b}</span>` : '<span class="row__v dim">not played</span>'}${ic('chev', 'chev')}</div>`).join('')}</div>
</main>${tabBar(p, 'play')}${homeInd}`,

  '2-play': (p) => `${statusBar(p)}
${playBar(p)}
<div class="hud"><div class="chip warn"><span>Mistakes</span><b>1/3</b></div><div class="chip"><span>Time</span><b>04:21</b></div></div>
<div class="board">${cells().join('')}</div>
<div class="tools">${[['undo', 'Undo'], ['erase', 'Erase'], ['pencil', 'Notes'], ['bulb', 'Hint', '3']].map(([k, l, b]) => `<div class="tool">${ic(k)}<span>${l}</span>${b ? `<i class="badge">${b}</i>` : ''}</div>`).join('')}</div>
<div class="numpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map((d) => `<div class="num${d === LOCK ? ' locked' : ''}${left(d) <= 0 ? ' done' : ''}"><b>${d}</b><small>${Math.max(left(d), 0)}</small></div>`).join('')}</div>
<p class="lockhint">${ic('check')} 7 locked · tap an empty cell to place it</p>${homeInd}`,

  '3-hint': (p) => `${statusBar(p)}
${playBar(p)}
<div class="hud"><div class="chip warn"><span>Mistakes</span><b>1/3</b></div><div class="chip"><span>Time</span><b>04:21</b></div></div>
<div class="board">${cells({ lock: 0, selected: -1, hint: 52 }).join('')}</div>
<div class="scrim"></div>
<div class="sheet">
  <div class="grab"></div>${p === 'ios' ? `<span class="sheet-x">${ic('close')}</span>` : ''}
  <div class="hint__head"><span class="tonal-ic">${ic('bulb')}</span><div><p class="eyebrow">Hint 1 of 3</p><h2 class="sheet__t">Hidden single</h2></div></div>
  <p class="hint__where">Row 6 · Column 8</p>
  <p class="hint__text">In this box, 5 can only go in this cell: every other empty cell already sees a 5 in its row or column.</p>
  <div class="btns"><span class="btn ghost">Show cell</span><span class="btn">Place 5</span></div>
</div>${homeInd}`,

  '4-daily': (p) => {
    const days = [];
    for (let i = 0; i < 6; i++) days.push('<i class="blank"></i>');
    for (let d = 1; d <= 30; d++) {
      const cls = d === 22 ? 'today' : d < 22 && ![4, 9, 10, 17].includes(d) ? 'done' : d < 22 ? 'miss' : 'future';
      days.push(`<i class="${cls}">${d}</i>`);
    }
    return `${statusBar(p)}
<main class="page">
  <h1 class="title">Daily</h1>
  <div class="hero-card">
    <p class="eyebrow">Today’s puzzle · Sun 22 Nov</p>
    <p class="hero-card__lv">Master</p>
    <div class="hero-card__foot"><span class="streak">${ic('flame')} 5-day streak</span><span class="btn small">${ic('play', 'fill')} Play</span></div>
  </div>
  <div class="cal-card">
    <div class="cal-head"><span>${ic('backIos')}</span><b>November 2026</b><span>${ic('chev')}</span></div>
    <div class="cal-dow">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d) => `<i>${d}</i>`).join('')}</div>
    <div class="cal">${days.join('')}</div>
    <p class="cal-foot"><span class="dot done"></span>Solved · 17 of 21</p>
  </div>
</main>${tabBar(p, 'daily')}${homeInd}`;
  },

  '5-stats': (p) => {
    const bars = [62, 40, 88, 55, 70, 0, 48, 92, 35, 66];
    return `${statusBar(p)}
<main class="page">
  <h1 class="title">Stats</h1>
  ${p === 'ios'
    ? `<div class="seg">${['Easy', 'Med.', 'Hard', 'Expert', 'Master', 'Extr.'].map((l) => `<span${l === 'Hard' ? ' class="on"' : ''}>${l}</span>`).join('')}</div>`
    : `<div class="chips">${['Easy', 'Medium', 'Hard', 'Expert', 'Master', 'Extreme'].map((l) => `<span class="fchip${l === 'Hard' ? ' on' : ''}">${l === 'Hard' ? ic('check') : ''}${l}</span>`).join('')}</div>`}
  <div class="tiles">
    <div class="tile wide"><div class="ring" style="--p:78"><b>78%</b></div><div><p class="eyebrow">Win rate</p><p class="tile__big">18 <span>of 23</span></p></div></div>
    <div class="tile gold"><p class="eyebrow">${ic('trophy')} Best time</p><p class="tile__big">11:04</p><p class="tile__sub">12 Nov</p></div>
    <div class="tile"><p class="eyebrow">Average</p><p class="tile__big">14:37</p><p class="tile__sub up">−0:42 this month</p></div>
    <div class="tile"><p class="eyebrow">Best score</p><p class="tile__big">1,860</p><p class="tile__sub">6 with no mistakes</p></div>
    <div class="tile"><p class="eyebrow">Streak</p><p class="tile__big">4</p><p class="tile__sub">best 7</p></div>
  </div>
  <p class="section">Last 10 games</p>
  <div class="chart">${bars.map((h, i) => `<i class="${h === 0 ? 'lost' : ''}${i === 9 ? ' last' : ''}" style="--h:${h || 100}%"></i>`).join('')}</div>
</main>${tabBar(p, 'stats')}${homeInd}`;
  },

  '6-win': (p) => {
    const mini = SOL.split('').map((v, i) => `<i class="${MASK[i] === 'g' ? 'g' : ''}">${v}</i>`).join('');
    return `${statusBar(p)}
${p === 'ios' ? `<header class="appbar ios-bar">${glass('close')}<span class="sp"></span>${glass('share')}</header>` : `<header class="appbar">${ic('close')}<span class="sp"></span>${ic('share')}</header>`}
<main class="page win">
  <p class="eyebrow">Solved · Hard</p>
  <p class="win__lede">Clean solve. Your time is</p>
  <div class="win__big"><b>10:52</b><span class="newbest">${ic('trophy')} new best</span></div>
  <div class="list nums">
    <div class="row"><span class="idx">01</span><span class="row__n">Points</span><span class="row__v big">1,860</span></div>
    <div class="row"><span class="idx">02</span><span class="row__n">Mistakes</span><span class="row__v big">0</span></div>
    <div class="row"><span class="idx">03</span><span class="row__n">Previous best</span><span class="row__v big">11:04</span></div>
  </div>
  <div class="win__board"><div class="mini">${mini}</div><p><span class="eyebrow">Streak</span><br>4 Hard wins in a row</p></div>
</main>
<div class="win__btns"><span class="btn tonal">Home</span><span class="btn">New game</span></div>${homeInd}`;
  },

  '7-settings': (p) => {
    const sw = (on) => `<span class="sw${on ? ' on' : ''}"><i>${on && p === 'android' ? ic('check') : ''}</i></span>`;
    const row = (icon, name, hint, right) => `<div class="srow"><span class="tonal-ic">${ic(icon)}</span><span class="srow__t"><span>${name}</span>${hint ? `<small>${hint}</small>` : ''}</span>${right}</div>`;
    return `${statusBar(p)}
<main class="page">
  <h1 class="title">Settings</h1>
  <p class="section acc">Game</p>
  <div class="group">
    ${row('autocheck', 'Show mistakes', 'Wrong numbers turn red', sw(true))}
    ${row('limit', 'Mistake limit', 'Game over after 3', sw(true))}
    ${row('eye', 'Highlight area', 'Row, column and box', sw(true))}
    ${row('same', 'Highlight same numbers', '', sw(true))}
    ${row('clock', 'Timer', '', sw(false))}
    ${row('sound', 'Sound effects', '', sw(true))}
  </div>
  <p class="section acc">Feel</p>
  <div class="group">
    ${row('vib', p === 'ios' ? 'Haptics' : 'Vibration', '', sw(true))}
    ${p === 'ios' ? row('moon', 'Appearance', '', '<span class="val">Dark</span>' + ic('chev', 'chev')) : row('moon', 'Theme', 'Dark', '')}
    ${p === 'ios' ? row('globe', 'Language', '', '<span class="val">English</span>' + ic('chev', 'chev')) : row('globe', 'Language', 'English', '')}
  </div>
  <p class="section acc">More</p>
  <div class="group">
    ${row('coffee', 'Support on Ko-fi', 'ko-fi.com/egenesio', ic('chev', 'chev'))}
    ${row('refresh', 'Up to date', 'v1.4', '<span class="btn ghost tiny">Check</span>')}
  </div>
</main>${tabBar(p, 'settings')}${homeInd}`;
  },
};

// ─── web sync proposal: New game pill + "Select difficulty" card ─────────
const pillPlay = '<svg class="ic fill" viewBox="0 0 24 24"><path d="M8 5.5v13l10-6.5z"/></svg>';
function syncHome(p, { resume }) {
  return `${statusBar(p)}
<main class="page">
  <div class="topright">${p === 'ios' ? `<span class="glassbtn">${ic('help')}</span>` : `<span class="iconbtn">${ic('help')}</span>`}</div>
  <h1 class="hero">Sudoku<span class="acc">.</span></h1>
  ${resume ? `<div class="pill pill--resume"><span><b>Continue</b><small>Hard · 04:21</small></span>${pillPlay}</div>` : ''}
  <div class="pill pill--new"><b>New game</b>${ic('plus')}</div>
</main>${tabBar(p, 'play')}${homeInd}`;
}
const syncScreens = {
  '1-home': (p) => syncHome(p, { resume: false }),
  '2-home-continue': (p) => syncHome(p, { resume: true }),
  '3-difficulty': (p) => `${syncHome(p, { resume: true })}
<div class="scrim blur"></div>
<div class="diffcard">
  <div class="diffcard__head"><h2 class="sheet__t">Select difficulty</h2><span class="xbtn">${ic('close')}</span></div>
  <p class="diffcard__warn">Your current game will be lost.</p>
  <div class="list">${LEVELS.map(([n, b], i) => `<div class="row"><span class="idx">0${i + 1}</span><span class="row__n">${n}</span>${b ? `<span class="row__v">best ${b}</span>` : ''}${ic('chev', 'chev')}</div>`).join('')}</div>
  <span class="btn ghost wide">Restart this puzzle</span>
</div>${homeInd}`,
};

// ─── styles ──────────────────────────────────────────────────────────────
const CSS = `
@font-face{font-family:Syne;src:url(${fontDir}/syne-latin-700-normal.woff2);font-weight:700}
*{box-sizing:border-box;margin:0;padding:0}
body{width:${W}px;height:${H}px;overflow:hidden;position:relative;background:var(--bg);color:var(--text);-webkit-font-smoothing:antialiased;font-size:15px}
body.android{--sys:"Noto Sans",sans-serif}
body.ios{--sys:"Adwaita Sans",sans-serif}
body{font-family:var(--sys);
  --syne:Syne,sans-serif;
  --bg:#1b1b1b;--raise:#262626;--raise2:#2e2e30;--line:rgba(255,255,255,.08);--line-hi:rgba(255,255,255,.16);
  --text:#efefef;--mid:#9a9aa2;--dim:#6a6a72;
  --accent:#8fa8ff;--ink:#0f1222;--acc-lo:color-mix(in srgb,var(--accent) 14%,transparent);--acc-md:color-mix(in srgb,var(--accent) 24%,transparent);
  --tonal:color-mix(in srgb,var(--accent) 18%,var(--raise));--on-tonal:color-mix(in srgb,var(--accent) 45%,#fff);
  --warn:#ff6b8a;--warn-lo:#3d1625;--on-warn:#ff9db3;--gold:#f5b73b;--gold-lo:rgba(245,183,59,.14);
  --switch-off:#3a3a3e;--glass:rgba(255,255,255,.1);--glass-line:rgba(255,255,255,.16)}
body.light{--bg:#f0eee8;--raise:#ffffff;--raise2:#e6e3dc;--line:rgba(0,0,0,.08);--line-hi:rgba(0,0,0,.16);
  --text:#17171a;--mid:#55555f;--dim:#8a8a94;--accent:#3f55b8;--ink:#fff;
  --acc-lo:color-mix(in srgb,var(--accent) 9%,transparent);--acc-md:color-mix(in srgb,var(--accent) 18%,transparent);
  --tonal:color-mix(in srgb,var(--accent) 12%,#fff);--on-tonal:color-mix(in srgb,var(--accent) 80%,#000);
  --warn:#d6335f;--warn-lo:#fbe2ea;--on-warn:#c62857;--gold:#b07d0a;--gold-lo:rgba(176,125,10,.12);--switch-off:#c9c6bf;
  --glass:rgba(255,255,255,.62);--glass-line:rgba(20,24,42,.08)}
.ic{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round;flex:none}
.ic.fill{fill:currentColor;stroke:none}
.sbar{height:44px;display:flex;align-items:center;padding:0 26px;font-size:14px;position:relative}
.sbar b{font-weight:600}.sb-r{margin-left:auto;font-size:11px;letter-spacing:2px;color:var(--text)}
.sbar .island{position:absolute;left:50%;top:10px;width:110px;height:30px;margin-left:-55px;border-radius:20px;background:#000}
.sbar .cam{position:absolute;left:50%;top:14px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:#000}
body.light .sbar .island,body.light .sbar .cam{background:#000}
.homebar{position:absolute;bottom:8px;left:50%;width:120px;height:4px;margin-left:-60px;border-radius:4px;background:var(--text);opacity:.85}
.page{padding:8px 20px 0;position:relative}
.eyebrow{font-size:11px;letter-spacing:.14em;text-transform:uppercase;color:var(--mid);font-weight:600;display:flex;align-items:center;gap:6px}
.eyebrow .ic{width:14px;height:14px}
.acc{color:var(--accent)}
.section{font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:var(--mid);font-weight:600;margin:22px 4px 10px}
.section.acc{color:var(--accent)}
.title{font-family:var(--syne);font-size:34px;letter-spacing:-.03em;line-height:1.1;margin:14px 0 18px}
.ios .title{font-family:var(--syne)}
/* home */
.topright{position:absolute;right:16px;top:0}
.iconbtn{display:grid;place-items:center;width:40px;height:40px;color:var(--text)}
.glassbtn{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--glass);border:1px solid var(--glass-line);box-shadow:inset 0 1px 0 rgba(255,255,255,.18)}
.hero{font-family:var(--syne);font-size:64px;letter-spacing:-.05em;line-height:1;margin:44px 0 26px}
.resume{display:flex;align-items:center;justify-content:space-between;padding:18px 18px 18px 20px;border-radius:24px;background:var(--tonal);color:var(--on-tonal)}
.ios .resume{border-radius:18px}
.resume .eyebrow{color:var(--on-tonal);opacity:.8}
.resume__lv{font-family:var(--syne);font-size:28px;letter-spacing:-.03em;color:var(--text);margin:4px 0 2px}
.resume__meta{font-size:13px;color:var(--on-tonal);font-variant-numeric:tabular-nums}
.fab{display:grid;place-items:center;width:60px;height:60px;border-radius:18px;background:var(--accent);color:var(--ink)}
.ios .fab{border-radius:50%}
.fab .ic{width:26px;height:26px}
.fab .ic.fill path{d:path("M8 5.5v13l10-6.5z")}
.list{display:flex;flex-direction:column;gap:3px}
.row{display:flex;align-items:center;gap:14px;min-height:56px;padding:0 14px 0 16px;background:var(--raise)}
.android .row:first-child{border-radius:20px 20px 6px 6px}.android .row:last-child{border-radius:6px 6px 20px 20px}.android .row{border-radius:6px}
.ios .list{gap:0;border-radius:14px;overflow:hidden}.ios .row+.row{box-shadow:inset 0 1px 0 var(--line)}
.idx{display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--raise2);font-size:11px;color:var(--mid);font-variant-numeric:tabular-nums}
.row__n{font-size:16px;flex:1}
.row__v{font-size:13px;color:var(--mid);font-variant-numeric:tabular-nums}.row__v.dim{color:var(--dim)}
.row__v.big{font-family:var(--syne);font-size:18px;color:var(--text)}
.chev{width:18px;height:18px;color:var(--dim)}
/* tab bar */
.tabbar{position:absolute;left:0;right:0;bottom:0;display:flex;justify-content:space-around}
.tabbar.android{height:88px;padding:10px 0 26px;background:var(--raise)}
.tabbar .tab{display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12px;font-weight:500;color:var(--mid);width:80px}
.tabbar.android .tab__i{display:grid;place-items:center;width:64px;height:32px;border-radius:16px}
.tabbar.android .tab.on{color:var(--text);font-weight:700}
.tabbar.android .tab.on .tab__i{background:var(--tonal);color:var(--on-tonal)}
.tabbar.ios{left:16px;right:16px;bottom:24px;height:62px;border-radius:31px;padding:6px;background:rgba(38,38,40,.72);border:1px solid var(--glass-line);box-shadow:inset 0 1px 0 rgba(255,255,255,.14),0 8px 24px rgba(0,0,0,.35);backdrop-filter:blur(24px)}
body.light .tabbar.ios{background:rgba(255,255,255,.78);box-shadow:inset 0 1px 0 #fff,0 8px 24px rgba(20,24,42,.1)}
.tabbar.ios .tab{justify-content:center;gap:2px;font-size:10px;border-radius:26px;flex:1}
.tabbar.ios .tab.on{background:var(--acc-lo);color:var(--accent)}
/* play */
.appbar{display:flex;align-items:center;gap:18px;height:56px;padding:0 18px}
.appbar__t{font-family:var(--syne);font-size:22px;letter-spacing:-.02em}
.appbar__s{font-size:13px;color:var(--mid);font-variant-numeric:tabular-nums;margin-left:-8px}
.sp{flex:1}
.hud{display:flex;justify-content:space-between;padding:2px 12px 10px}
.chip{display:flex;align-items:baseline;gap:8px;padding:7px 12px;border-radius:12px;background:var(--raise)}
.chip span{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:var(--mid);font-weight:600}
.chip b{font-family:var(--syne);font-size:16px;font-variant-numeric:tabular-nums}
.chip.warn{background:var(--warn-lo)}.chip.warn span,.chip.warn b{color:var(--on-warn)}
.board{margin:0 8px;display:grid;grid-template-columns:repeat(9,1fr);border-radius:14px;overflow:hidden;background:var(--raise);border:1.5px solid var(--line-hi);aspect-ratio:1}
.cell{display:grid;place-items:center;font-family:var(--syne);font-size:23px;box-shadow:inset -1px -1px 0 var(--line);color:var(--accent);position:relative}
.cell.given{color:var(--text)}
.cell.br{box-shadow:inset -1.5px -1px 0 var(--line-hi)}.cell.bb{box-shadow:inset -1px -1.5px 0 var(--line-hi)}.cell.br.bb{box-shadow:inset -1.5px -1.5px 0 var(--line-hi)}
.cell.same{background:var(--acc-md)}
.cell.sel{background:var(--acc-lo);outline:2px solid var(--accent);outline-offset:-2px;border-radius:6px}
.cell.wrong{color:var(--warn);background:color-mix(in srgb,var(--warn) 14%,transparent)}
.cell.hint{background:var(--gold-lo);outline:2px solid var(--gold);outline-offset:-2px;border-radius:6px;z-index:2}
.notes{display:grid;grid-template-columns:repeat(3,1fr);width:100%;height:100%;padding:3px;font-family:var(--sys);font-size:9px;color:var(--mid);text-align:center;line-height:1}
.notes i{font-style:normal;display:grid;place-items:center}
.tools{display:flex;gap:8px;padding:16px 12px 0}
.tool{flex:1;display:flex;flex-direction:column;align-items:center;gap:4px;padding:10px 0 8px;border-radius:16px;background:var(--raise);font-size:12px;color:var(--mid);position:relative}
.tool .ic{color:var(--text)}
.badge{position:absolute;top:-5px;right:12px;min-width:20px;height:20px;border-radius:10px;background:var(--accent);color:var(--ink);font-style:normal;font-size:11px;font-weight:700;display:grid;place-items:center}
.numpad{display:grid;grid-template-columns:repeat(9,1fr);gap:4px;padding:12px 8px 0}
.num{display:flex;flex-direction:column;align-items:center;padding:6px 0 5px;border-radius:14px}
.num b{font-family:var(--syne);font-size:32px;line-height:1.1;color:var(--accent)}
.num small{font-size:10px;color:var(--dim);font-variant-numeric:tabular-nums}
.num.locked{background:var(--accent)}.num.locked b,.num.locked small{color:var(--ink)}
.num.done{opacity:.18}
.lockhint{display:flex;justify-content:center;align-items:center;gap:6px;margin-top:12px;font-size:12px;color:var(--mid)}
.lockhint .ic{width:14px;height:14px;color:var(--accent)}
/* sheet */
.scrim{position:absolute;inset:0;background:rgba(0,0,0,.35)}
.sheet{position:absolute;left:0;right:0;bottom:0;padding:10px 22px 40px;background:var(--raise);border-radius:28px 28px 0 0}
.ios .sheet{border-radius:24px 24px 0 0}
.grab{width:36px;height:4px;border-radius:4px;background:var(--line-hi);margin:0 auto 18px}
.hint__head{display:flex;align-items:center;gap:14px}
.tonal-ic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:var(--tonal);color:var(--on-tonal);flex:none}
.tonal-ic .ic{width:20px;height:20px}
.hint__head .tonal-ic{width:48px;height:48px;border-radius:16px}
.hint__head .eyebrow{color:var(--gold)}
.sheet__t{font-family:var(--syne);font-size:26px;letter-spacing:-.03em;line-height:1.15}
.hint__where{margin:14px 0 6px;font-size:12px;letter-spacing:.1em;text-transform:uppercase;color:var(--mid);font-weight:600}
.hint__text{font-size:15px;line-height:1.5;color:var(--text);opacity:.85;margin-bottom:20px}
.btns{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;border-radius:24px;background:var(--accent);color:var(--ink);font-size:16px;font-weight:600}
.ios .btn{height:50px;border-radius:14px}
.btn.ghost{background:transparent;color:var(--text);border:1px solid var(--line-hi)}
.btn.tonal{background:var(--tonal);color:var(--on-tonal)}
.btn.small{height:40px;padding:0 18px;font-size:15px}.btn.small .ic{width:16px;height:16px}
.btn.tiny{height:34px;padding:0 14px;font-size:14px}
.btn .ic.fill path{d:path("M8 5.5v13l10-6.5z")}
/* daily */
.hero-card{padding:20px;border-radius:24px;background:var(--tonal);color:var(--on-tonal)}
.ios .hero-card{border-radius:18px}
.hero-card .eyebrow{color:var(--on-tonal);opacity:.85}
.hero-card__lv{font-family:var(--syne);font-size:40px;letter-spacing:-.04em;color:var(--text);margin:6px 0 16px}
.hero-card__foot{display:flex;align-items:center;justify-content:space-between}
.streak{display:flex;align-items:center;gap:6px;font-size:14px}.streak .ic{width:18px;height:18px;color:var(--gold)}
.cal-card{margin-top:12px;padding:16px;border-radius:24px;background:var(--raise)}
.ios .cal-card{border-radius:18px}
.cal-head{display:flex;align-items:center;justify-content:space-between;font-size:16px;margin-bottom:12px}.cal-head b{font-weight:600}
.cal-head .ic{width:20px;height:20px;color:var(--mid)}
.cal-dow,.cal{display:grid;grid-template-columns:repeat(7,1fr);text-align:center}
.cal-dow i{font-style:normal;font-size:11px;color:var(--dim);padding-bottom:6px}
.cal i{font-style:normal;display:grid;place-items:center;height:40px;margin:2px;border-radius:12px;font-size:14px;font-variant-numeric:tabular-nums}
.cal i.done{background:var(--acc-md);color:var(--text)}
.cal i.miss{color:var(--mid)}
.cal i.future{color:var(--dim)}
.cal i.today{background:var(--accent);color:var(--ink);font-weight:700}
.cal-foot{display:flex;align-items:center;gap:8px;margin-top:10px;font-size:13px;color:var(--mid)}
.dot{width:10px;height:10px;border-radius:4px;background:var(--acc-md)}
/* stats */
.chips{display:flex;gap:8px;overflow:hidden;margin:0 -20px 16px;padding:0 20px}
.fchip{display:inline-flex;align-items:center;gap:6px;height:34px;padding:0 14px;border-radius:10px;border:1px solid var(--line-hi);font-size:14px;color:var(--mid);white-space:nowrap}
.fchip.on{background:var(--tonal);color:var(--on-tonal);border-color:transparent}.fchip .ic{width:16px;height:16px}
.ios .fchip{border-radius:17px}
.tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.tile{padding:14px 16px;border-radius:20px;background:var(--raise)}
.ios .tile{border-radius:16px}
.tile.wide{grid-column:1/-1;display:flex;align-items:center;gap:18px}
.tile.gold{background:var(--gold-lo)}.tile.gold .eyebrow{color:var(--gold)}
.tile__big{font-family:var(--syne);font-size:30px;letter-spacing:-.03em;margin-top:4px;font-variant-numeric:tabular-nums}
.tile__big span{font-family:var(--sys);font-size:14px;color:var(--mid);letter-spacing:0}
.tile__sub{font-size:12px;color:var(--mid)}.tile__sub.up{color:var(--accent)}
.ring{width:72px;height:72px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(var(--accent) calc(var(--p)*1%),var(--raise2) 0);position:relative}
.ring::before{content:"";position:absolute;inset:8px;border-radius:50%;background:var(--raise)}
.ring b{position:relative;font-family:var(--syne);font-size:17px}
.chart{display:grid;grid-template-columns:repeat(10,1fr);align-items:end;gap:8px;height:110px;padding:14px 16px;border-radius:20px;background:var(--raise)}
.chart i{height:var(--h);border-radius:6px;background:var(--accent);opacity:.45}
.chart i.last{opacity:1}.chart i.lost{background:var(--warn);opacity:.8;height:14px}
/* win */
.win{padding-top:10px}
.win .eyebrow{color:var(--accent)}
.win__lede{font-size:15px;color:var(--mid);margin-top:6px}
.win__big{display:flex;align-items:center;gap:12px;margin:6px 0 18px}
.win__big b{font-family:var(--syne);font-size:84px;letter-spacing:-.05em;line-height:1;color:var(--accent);font-variant-numeric:tabular-nums}
.newbest{display:inline-flex;align-items:center;gap:5px;padding:5px 10px;border-radius:8px;background:var(--gold-lo);color:var(--gold);font-size:12px;font-weight:600}
.newbest .ic{width:14px;height:14px}
.list.nums .row{min-height:52px}
.win__board{display:flex;align-items:center;gap:18px;margin-top:10px;padding:14px;border-radius:20px;background:var(--raise)}
.win__board p{font-size:14px;line-height:1.5;color:var(--text)}
.mini{display:grid;grid-template-columns:repeat(9,12px);gap:1px}
.mini i{width:12px;height:12px;border-radius:2px;background:var(--acc-md);font-size:0}
.mini i.g{background:var(--line-hi)}
.win__btns{position:absolute;left:20px;right:20px;bottom:34px;display:grid;grid-template-columns:1fr 2fr;gap:10px}
/* iOS: glass buttons, centred title, segmented control, plain list indexes */
.ios-bar{gap:10px;padding:0 16px;height:58px;position:relative}
.ios-bar .glassbtn .ic{width:20px;height:20px}
.ios-title{position:absolute;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;line-height:1.15}
.ios-title b{font-family:var(--syne);font-size:18px;letter-spacing:-.01em}
.ios-title small{font-size:11px;color:var(--mid);font-variant-numeric:tabular-nums}
.ios-end{margin-left:auto;display:flex;gap:10px}
.ios .hud{padding:0 12px 10px}
.ios .chip{border-radius:10px}
.sheet-x{position:absolute;top:18px;right:18px;display:grid;place-items:center;width:30px;height:30px;border-radius:50%;background:var(--raise2);color:var(--mid)}
.sheet-x .ic{width:16px;height:16px;stroke-width:2.2}
.ios .sheet{padding-top:8px}
.ios .hint__head .tonal-ic{display:none}
.seg{display:grid;grid-template-columns:repeat(6,1fr);padding:2px;border-radius:9px;background:var(--raise2);margin-bottom:16px;font-size:13px;text-align:center}
.seg span{padding:6px 0;border-radius:7px;color:var(--text)}
.seg span.on{background:var(--raise);font-weight:600;box-shadow:0 1px 4px rgba(0,0,0,.25)}
body.light .seg span.on{background:#fff}
.ios .idx{background:none;width:22px;font-size:12px;color:var(--dim)}
.ios .resume .fab{border-radius:50%}
.val{font-size:15px;color:var(--mid)}
.ios .srow .chev{margin-left:2px}
/* web sync: pills and the difficulty card */
.pill{display:flex;align-items:center;justify-content:space-between;min-height:68px;padding:0 24px;border-radius:34px;background:#efefef;color:#17171a;margin-bottom:10px;box-shadow:0 10px 28px rgba(0,0,0,.25)}
.pill b{font-size:17px;font-weight:600}
.pill small{display:block;font-size:13px;opacity:.65;font-variant-numeric:tabular-nums;margin-top:2px}
.pill .ic{width:22px;height:22px;stroke-width:2.2}
.pill--resume{min-height:76px}
body.light .pill{background:#17171a;color:#fafafa}
body.light .pill--new{background:var(--accent);color:#fff}
.tonal-ic.sm{width:32px;height:32px}.tonal-ic.sm .ic{width:17px;height:17px}
.scrim.blur{background:rgba(0,0,0,.45);backdrop-filter:blur(6px)}
body.light .scrim.blur{background:rgba(240,238,232,.55)}
.diffcard{position:absolute;left:16px;right:16px;top:150px;padding:20px 16px 16px;border-radius:28px;background:var(--raise);box-shadow:0 24px 60px rgba(0,0,0,.45)}
.ios .diffcard{border-radius:22px}
.diffcard__head{display:flex;align-items:center;justify-content:space-between;padding:0 6px 4px}
.xbtn{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:var(--raise2);color:var(--mid)}.xbtn .ic{width:16px;height:16px;stroke-width:2.2}
.diffcard__warn{font-size:13px;color:var(--mid);padding:0 6px 12px}
.diffcard .row{background:var(--raise2)}
.btn.wide{display:flex;width:100%;margin-top:12px}
/* settings */
.group{display:flex;flex-direction:column;gap:3px}
.srow{display:flex;align-items:center;gap:14px;min-height:62px;padding:8px 14px;background:var(--raise);border-radius:6px}
.android .group .srow:first-child{border-radius:20px 20px 6px 6px}.android .group .srow:last-child{border-radius:6px 6px 20px 20px}
.ios .group{gap:0;border-radius:14px;overflow:hidden}.ios .srow{border-radius:0;min-height:52px}.ios .srow+.srow{box-shadow:inset 54px 1px 0 var(--raise),inset 0 1px 0 var(--line)}
.ios .srow .tonal-ic{width:30px;height:30px;border-radius:8px;background:var(--accent);color:var(--ink)}
.ios .srow .tonal-ic .ic{width:17px;height:17px}
.srow__t{flex:1;display:flex;flex-direction:column;font-size:16px}
.srow__t small{font-size:13px;color:var(--mid)}
.sw{width:52px;height:32px;border-radius:16px;background:var(--switch-off);position:relative;flex:none}
.sw i{position:absolute;top:8px;left:8px;width:16px;height:16px;border-radius:50%;background:var(--mid);display:grid;place-items:center}
.sw.on{background:var(--accent)}.sw.on i{left:24px;top:4px;width:24px;height:24px;background:var(--ink)}
.sw.on i .ic{width:14px;height:14px;color:var(--accent);stroke-width:2.6}
.ios .sw{width:51px;height:31px}.ios .sw i{top:2px;left:2px;width:27px;height:27px;background:#fff;box-shadow:0 2px 4px rgba(0,0,0,.25)}
.ios .sw.on i{left:22px;top:2px;width:27px;height:27px;background:#fff}
`;

// ─── icon options ────────────────────────────────────────────────────────
function iconSvg(kind, dark = true) {
  const bg = dark ? '#0a0a0a' : '#f0eee8';
  const line = dark ? '#5c5c66' : '#a3a1a8';
  const acc = dark ? '#8fa8ff' : '#3f55b8';
  const S = 512;
  let body = '';
  if (kind === 'A') {
    // one 3×3 box drawn with hairlines; the centre cell is the accent
    const x0 = 136, s = 80;
    body += `<rect x="${x0}" y="${x0}" width="${3 * s}" height="${3 * s}" rx="34" fill="none" stroke="${line}" stroke-width="10"/>`;
    for (let k = 1; k < 3; k++) {
      body += `<path d="M${x0 + k * s} ${x0 + 14}V${x0 + 3 * s - 14}M${x0 + 14} ${x0 + k * s}H${x0 + 3 * s - 14}" stroke="${line}" stroke-width="6" stroke-linecap="round"/>`;
    }
    body += `<rect x="${x0 + s - 14}" y="${x0 + s - 14}" width="${s + 28}" height="${s + 28}" rx="30" fill="${acc}" opacity=".16"/>`;
    body += `<rect x="${x0 + s + 8}" y="${x0 + s + 8}" width="${s - 16}" height="${s - 16}" rx="16" fill="${acc}"/>`;
  } else if (kind === 'B') {
    // the same box, the centre cell holds an accent digit instead of a fill
    const x0 = 136, s = 80;
    body += `<rect x="${x0}" y="${x0}" width="${3 * s}" height="${3 * s}" rx="34" fill="none" stroke="${line}" stroke-width="10"/>`;
    for (let k = 1; k < 3; k++) {
      body += `<path d="M${x0 + k * s} ${x0 + 14}V${x0 + 3 * s - 14}M${x0 + 14} ${x0 + k * s}H${x0 + 3 * s - 14}" stroke="${line}" stroke-width="6" stroke-linecap="round"/>`;
    }
    body += `<rect x="${x0 + s - 10}" y="${x0 + s - 10}" width="${s + 20}" height="${s + 20}" rx="26" fill="${acc}" opacity=".16"/>`;
    body += `<text x="256" y="283" text-anchor="middle" font-family="Syne" font-weight="700" font-size="78" fill="${acc}">5</text>`;
  } else {
    // current icon
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const on = r === 1 && c === 1;
      body += `<rect x="${128 + c * 92}" y="${128 + r * 92}" width="76" height="76" rx="16" fill="${on ? (dark ? '#6aa8ff' : '#2563eb') : '#5c5c66'}"/>`;
    }
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}" viewBox="0 0 ${S} ${S}"><rect width="${S}" height="${S}" fill="${bg}"/>${body}</svg>`;
}
async function iconSheet() {
  const kinds = [['A', 'A · box + filled cell'], ['B', 'B · box + digit'], ['C', 'today']];
  const size = 220, gap = 40, labelH = 40;
  const tiles = [];
  for (const [i, [k]] of kinds.entries()) {
    for (const [j, dark] of [true, false].entries()) {
      const svg = iconSvg(k, dark);
      const html = `<!doctype html><html><head><style>@font-face{font-family:Syne;src:url(${fontDir}/syne-latin-700-normal.woff2);font-weight:700}body{margin:0}</style></head><body>${svg}</body></html>`;
      const f = join(build, `icon-${k}-${j}.html`);
      await writeFile(f, html);
      const png = join(build, `icon-${k}-${j}.png`);
      execFileSync(CHROME, ['--no-sandbox', '--disable-gpu', '--hide-scrollbars', '--window-size=512,512', '--virtual-time-budget=2000', `--screenshot=${png}`, `file://${f}`], { stdio: 'ignore' });
      // rounded-square mask like a launcher
      const mask = Buffer.from(`<svg width="${size}" height="${size}"><rect width="${size}" height="${size}" rx="${size * 0.23}" fill="#fff"/></svg>`);
      const buf = await sharp(png).resize(size, size).composite([{ input: mask, blend: 'dest-in' }]).png().toBuffer();
      tiles.push({ input: buf, left: gap + i * (size + gap), top: gap + j * (size + gap) });
    }
  }
  const width = kinds.length * size + (kinds.length + 1) * gap;
  const height = 2 * size + 3 * gap + labelH;
  const labels = Buffer.from(`<svg width="${width}" height="${height}">${kinds.map(([, l], i) => `<text x="${gap + i * (size + gap) + size / 2}" y="${height - 18}" text-anchor="middle" font-family="Noto Sans" font-size="20" fill="#9a9aa2">${l}</text>`).join('')}</svg>`);
  await sharp({ create: { width, height, channels: 3, background: '#2a2a2c' } })
    .composite([...tiles, { input: labels, left: 0, top: 0 }])
    .png()
    .toFile(join(outDir, 'icon-options.png'));
}

// ─── render ──────────────────────────────────────────────────────────────
const variants = [];
if (SET === 'websync') {
  Object.assign(screens, syncScreens);
  for (const key of Object.keys(syncScreens)) variants.push({ p: 'android', key, theme: 'dark' });
  variants.push({ p: 'android', key: '2-home-continue', theme: 'light', name: '4-home-continue-light' });
  variants.push({ p: 'android', key: '3-difficulty', theme: 'light', name: '5-difficulty-light' });
}
for (const p of SET === 'websync' ? [] : ['android', 'ios']) {
  for (const key of Object.keys(screens)) variants.push({ p, key, theme: 'dark' });
  variants.push({ p, key: '1-home', theme: 'light', name: '8-home-light' });
  variants.push({ p, key: '2-play', theme: 'light', name: '9-play-light' });
}

await rm(build, { recursive: true, force: true });
await mkdir(build, { recursive: true });
const shots = { ios: [], android: [] };
for (const v of variants) {
  const name = v.name || v.key;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>${CSS}</style></head>
<body class="${v.p} ${v.theme}">${screens[v.key](v.p)}</body></html>`;
  const file = join(build, `${v.p}-${name}.html`);
  await writeFile(file, html);
  await mkdir(join(outDir, v.p), { recursive: true });
  const png = join(outDir, v.p, `${v.p}-${name}.png`);
  execFileSync(CHROME, [
    '--no-sandbox', '--disable-gpu', '--hide-scrollbars', `--window-size=${W},${H}`,
    '--force-device-scale-factor=2', '--virtual-time-budget=3000', `--screenshot=${png}`, `file://${file}`,
  ], { stdio: 'ignore' });
  shots[v.p].push(png);
}
for (const p of ['ios', 'android']) {
  if (!shots[p].length) continue;
  const gap = 24;
  const tiles = await Promise.all(shots[p].map((f) => sharp(f).resize(W, H).png().toBuffer()));
  await sharp({ create: { width: tiles.length * W + (tiles.length + 1) * gap, height: H + 2 * gap, channels: 3, background: '#0e0e10' } })
    .composite(tiles.map((input, i) => ({ input, left: gap + i * (W + gap), top: gap })))
    .png()
    .toFile(join(outDir, p, `0-${p}-overview.png`));
}
if (SET === 'websync') console.log('docs/mockups/websync: ' + variants.length + ' screens + overview');
else {
  await iconSheet();
  console.log('docs/mockups/redesign: ' + variants.length + ' screens + 2 overviews + icon options');
}
