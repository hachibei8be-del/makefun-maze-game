// The twelve districts of the paper city, plus the endless cartographer mode.
// Every district asks the same question with a different accent: how much of
// the map will you ink before you dare the exit?

export const DISTRICTS = [
  {
    name: 'The Surveyor\'s Quarter', short: 'Surveyor\'s Quarter',
    palette: { paper: '#f3e5c3', ink: '#274156', wall: '#3d2c1e', accent: '#c8542e', glow: '#e9a13b', floor: '#e8d5a8' },
    blurb: 'Where every map begins: one well, one key, no excuses.',
  },
  {
    name: 'The Indigo Docks', short: 'Indigo Docks',
    palette: { paper: '#dfe9e4', ink: '#173f5f', wall: '#1d2b3a', accent: '#20639b', glow: '#3caea3', floor: '#c9dcd2' },
    blurb: 'Tide charts and thorn nets. The wells run blue here.',
  },
  {
    name: 'The Vermilion Market', short: 'Vermilion Market',
    palette: { paper: '#f7e3c8', ink: '#5c2317', wall: '#4a2418', accent: '#d64533', glow: '#f2a541', floor: '#efd0a4' },
    blurb: 'Stalls, shortcuts and expensive ink. Count your steps.',
  },
  {
    name: 'The Night Archive', short: 'Night Archive',
    palette: { paper: '#2b2f4a', ink: '#e8e4f5', wall: '#12142a', accent: '#9d7bd8', glow: '#ffd166', floor: '#363b5e' },
    blurb: 'The last shelves. Ink glows; the exit only opens for a finished map.',
  },
];

// cols/rows: maze size. need: map % that unlocks the exit. ink: tank size.
// par: gold-medal step budget. thorns: hazard cells. wells: refill points.
export const LEVELS = [
  { district: 0, title: 'First Survey',        cols: 11, rows: 8,  seed: 1101, need: 35, ink: 90,  par: 46,  thorns: 0, wells: 2, key: false },
  { district: 0, title: 'The Brass Key',       cols: 13, rows: 9,  seed: 1207, need: 40, ink: 95,  par: 58,  thorns: 2, wells: 2, key: true },
  { district: 0, title: 'Parchment Alleys',    cols: 15, rows: 10, seed: 1313, need: 45, ink: 100, par: 72,  thorns: 4, wells: 3, key: true },
  { district: 1, title: 'Low Tide',            cols: 15, rows: 10, seed: 2113, need: 45, ink: 95,  par: 74,  thorns: 5, wells: 3, key: true },
  { district: 1, title: 'Thorn Nets',          cols: 17, rows: 11, seed: 2219, need: 50, ink: 100, par: 88,  thorns: 8, wells: 3, key: true },
  { district: 1, title: 'The Drowned Chart',   cols: 19, rows: 12, seed: 2323, need: 52, ink: 105, par: 104, thorns: 10, wells: 4, key: true },
  { district: 2, title: 'Stall Rows',          cols: 19, rows: 12, seed: 3121, need: 52, ink: 100, par: 106, thorns: 10, wells: 4, key: true },
  { district: 2, title: 'Expensive Ink',       cols: 21, rows: 13, seed: 3229, need: 55, ink: 95,  par: 122, thorns: 12, wells: 4, key: true },
  { district: 2, title: 'The Auction Maze',    cols: 23, rows: 14, seed: 3331, need: 58, ink: 105, par: 140, thorns: 14, wells: 5, key: true },
  { district: 3, title: 'Candle Stacks',       cols: 23, rows: 14, seed: 4133, need: 58, ink: 105, par: 142, thorns: 14, wells: 5, key: true },
  { district: 3, title: 'The Sealed Wing',     cols: 25, rows: 15, seed: 4241, need: 62, ink: 110, par: 162, thorns: 16, wells: 5, key: true },
  { district: 3, title: 'INKSPIRE',            cols: 27, rows: 16, seed: 4343, need: 65, ink: 115, par: 184, thorns: 18, wells: 6, key: true },
];

export const DIFFICULTIES = [
  { id: 'apprentice', label: 'Apprentice', inkMul: 1.5, needMul: 0.8 },
  { id: 'cartographer', label: 'Cartographer', inkMul: 1.0, needMul: 1.0 },
  { id: 'master', label: 'Master of Ink', inkMul: 0.75, needMul: 1.15 },
];

export function endlessLevel(n, seed) {
  const cols = Math.min(31, 13 + n * 2);
  const rows = Math.min(19, 9 + n);
  return {
    district: n % DISTRICTS.length,
    title: `Endless Chart ${n + 1}`,
    cols, rows, seed,
    need: Math.min(70, 42 + n * 3),
    ink: 100 + n * 4,
    par: Math.round(cols * rows * 0.42),
    thorns: 4 + n * 2,
    wells: 3 + Math.min(3, n),
    key: true,
    endless: n,
  };
}
