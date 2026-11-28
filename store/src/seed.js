// Sample state for the store screenshots, evaluated in the app WebView by
// capture.sh. __LANG__ and __STAGE__ are replaced before it runs:
//   play — a Hard game in progress (1 mistake, some notes), stats, history, daily
//   win  — the same, but one cell from solved and no mistakes
(async () => {
  const S = window.SudokuStorage;
  await S.ready;
  const SOL = '534678912672195348198342567859761423426853791713924856961537284287419635345286179';
  const MASK = 'gg..g....g..ggg....gg....g.g...g...gg..g.g..gg...g...g.g....gg....ggg..g....g..gg';
  const sol = SOL.split('').map(Number);
  const puzzle = sol.map((v, i) => (MASK[i] === 'g' ? v : 0));
  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const bit = (d) => 1 << (d - 1);

  const game = {
    mode: 'level', date: '', level: 'hard', seed: 1,
    puzzle, solution: sol, values: puzzle.slice(),
    notes: new Array(81).fill(0), scored: new Array(81).fill(0), history: [],
    mistakes: 1, hints: 3, time: 261, score: 1240, second: false, paused: false, lost: false, won: false,
  };
  if ('__STAGE__' === 'win') {
    game.values = sol.slice();
    game.values[78] = 0; // one non-given cell is left for the capture to place (a 1)
    game.mistakes = 0;
    game.time = 652;
    game.score = 1560;
  } else {
    for (const i of [2, 11, 20, 30, 31, 39, 49, 57, 64]) game.values[i] = sol[i];
    game.values[76] = 2; // one wrong number
    game.notes[5] = bit(2) | bit(8);
    game.notes[23] = bit(5) | bit(6);
    game.notes[60] = bit(4) | bit(8);
  }

  const stats = {
    easy: { started: 9, won: 9, perfect: 5, bestTime: 192, bestDate: `${ym}-02`, totalTime: 9 * 260, streak: 9, bestStreak: 9, bestScore: 640 },
    medium: { started: 12, won: 11, perfect: 4, bestTime: 408, bestDate: `${ym}-05`, totalTime: 11 * 520, streak: 3, bestStreak: 6, bestScore: 1120 },
    hard: { started: 23, won: 18, perfect: 6, bestTime: 664, bestDate: `${ym}-12`, totalTime: 18 * 877, streak: 4, bestStreak: 7, bestScore: 1860 },
  };
  const times = [700, 540, 1100, 760, 900, 0, 640, 1180, 500, 820];
  const history = times.map((t, i) => ({ d: `${ym}-${pad(Math.min(10 + i, 28))}`, lv: 'hard', t: t || 400, s: 1200, m: i === 9 ? 0 : 1, r: t ? 'won' : 'lost' }));
  const daily = {};
  for (let d = 1; d < now.getDate(); d++) if (![4, 9, 10, 17].includes(d)) daily[`${ym}-${pad(d)}`] = { time: 600 + d * 7, score: 1200, level: 'hard' };

  S.setItem('sudoku:game', JSON.stringify(game));
  S.setItem('sudoku:stats', JSON.stringify(stats));
  S.setItem('sudoku:history', JSON.stringify(history));
  S.setItem('sudoku:daily', JSON.stringify(daily));
  S.setItem('theme', 'dark');
  S.setItem('lang', '__LANG__');
  S.setItem('native:kofi-never', '1'); // no Ko-fi sheet in the shots
  S.setItem('native:update-check', String(Date.now())); // no update dot
  S.setItem('native:update-found', '');
  await new Promise((r) => setTimeout(r, 600));
  return 1;
})()
