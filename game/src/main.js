// INKSPIRE — game state, input and the ink economy.
// Core rule: the exit is sealed until enough of the map is inked (and the
// brass key is in hand). Ink only spreads on new ground, wells refill it,
// so every route is a wager: shortest path, or a finished map?

import { generateMaze, bfs, scatter, makeRng, DIRS } from './maze.js';
import { DISTRICTS, LEVELS, DIFFICULTIES, endlessLevel } from './levels.js';
import { draw, mazeOrigin, W, H } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const shot = params.get('shot');

const state = {
  screen: 'title',
  levelIndex: 0,
  difficulty: DIFFICULTIES[1],
  now: 0,
  message: '',
  totalStars: 0,
  showAll: false,
};

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function loadLevel(levelDef) {
  const district = DISTRICTS[levelDef.district];
  const level = { ...levelDef, districtName: district.name };
  const maze = generateMaze(level.cols, level.rows, level.seed, 0.07);
  const start = maze.at(0, level.rows - 1);
  const exit = maze.at(level.cols - 1, 0);
  const rng = makeRng(level.seed * 7 + 13);
  const { dist } = bfs(maze, start);
  const keyOf = (c) => c.y * maze.cols + c.x;
  const forbidden = new Set([keyOf(start), keyOf(exit)]);
  const far = Math.floor((level.cols + level.rows) / 3);
  const keyCell = level.key ? scatter(maze, rng, 1, forbidden, far, dist)[0] : null;
  const wells = scatter(maze, rng, level.wells, forbidden, 3, dist);
  const stars = scatter(maze, rng, 3, forbidden, far, dist);
  const thorns = scatter(maze, rng, level.thorns, forbidden, 4, dist);
  const inkMax = Math.round(level.ink * state.difficulty.inkMul);
  Object.assign(state, {
    level, maze, start, exit, keyCell, wells, stars, thorns,
    palette: district.palette,
    player: { x: start.x, y: start.y },
    inked: new Set([keyOf(start)]),
    starsTaken: new Set(),
    hasKey: !level.key,
    ink: inkMax, inkMax,
    needPct: Math.min(90, Math.round(level.need * state.difficulty.needMul)),
    steps: 0,
    startedAt: performance.now(),
    elapsed: 0,
    walkQueue: [],
    walkTimer: 0,
    message: district.blurb,
    result: null,
  });
  updateDerived();
}

function updateDerived() {
  state.mapPct = Math.round((state.inked.size / state.maze.cells.length) * 100);
  state.exitOpen = state.mapPct >= state.needPct && state.hasKey;
  state.timeText = fmtTime(state.elapsed);
}

function cellOf(x, y) { return state.maze.at(x, y); }
function keyOf(c) { return c.y * state.maze.cols + c.x; }

function tryMove(dx, dy) {
  if (state.screen !== 'play') return;
  const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
  if (!dir) return;
  const here = cellOf(state.player.x, state.player.y);
  if (here.walls[dir.wall]) { sfx.denied(); return; }
  const next = cellOf(state.player.x + dx, state.player.y + dy);
  if (!next) return;
  state.player = { x: next.x, y: next.y };
  state.steps += 1;
  sfx.step();
  const k = keyOf(next);
  if (!state.inked.has(k) && state.ink > 0) {
    state.inked.add(k);
    state.ink -= 1;
    if (state.inked.size % 12 === 0) sfx.ink();
  }
  if (state.wells.some((w) => keyOf(w) === k) && state.ink < state.inkMax) {
    state.ink = state.inkMax;
    state.message = 'Ink well — tank refilled.';
    sfx.well();
  }
  if (state.keyCell && !state.hasKey && keyOf(state.keyCell) === k) {
    state.hasKey = true;
    state.message = 'Brass key in hand!';
    sfx.key();
  }
  if (state.stars.some((s) => keyOf(s) === k) && !state.starsTaken.has(k)) {
    state.starsTaken.add(k);
    state.message = `Star charted ★ ${state.starsTaken.size}/3`;
    sfx.star();
  }
  if (state.thorns.some((t) => keyOf(t) === k)) {
    state.player = { x: state.start.x, y: state.start.y };
    state.ink = Math.max(0, state.ink - 8);
    state.message = 'Thorns! Back to the start flag.';
    sfx.thorn();
  }
  const wasOpen = state.exitOpen;
  updateDerived();
  if (!wasOpen && state.exitOpen) {
    state.message = 'The exit unseals…';
    sfx.unlock();
  }
  if (next === state.exit) {
    if (state.exitOpen) winLevel();
    else {
      state.message = `Sealed. Ink ${state.needPct}% of the map${state.level.key && !state.hasKey ? ' and bring the key' : ''}.`;
      sfx.denied();
    }
  }
}

function winLevel() {
  const par = state.level.par;
  const medal = state.steps <= par ? '🥇 GOLD' : state.steps <= par * 1.35 ? '🥈 SILVER' : '🥉 BRONZE';
  const storeKey = `inkspire-best-${state.level.title}`;
  let best = null;
  try {
    const prev = Number(localStorage.getItem(storeKey) || 0);
    if (!prev || state.elapsed < prev) localStorage.setItem(storeKey, String(Math.round(state.elapsed)));
    best = fmtTime(Math.min(prev || Infinity, state.elapsed));
  } catch { /* storage unavailable: the run still counts */ }
  state.result = {
    medal, steps: state.steps, mapPct: state.mapPct,
    stars: state.starsTaken.size, timeText: fmtTime(state.elapsed), best,
  };
  state.totalStars += state.starsTaken.size;
  state.screen = 'win';
  sfx.win();
}

function nextLevel() {
  if (state.level.endless !== undefined) {
    const n = state.level.endless + 1;
    loadLevel(endlessLevel(n, 9000 + n * 131));
  } else if (state.levelIndex + 1 < LEVELS.length) {
    state.levelIndex += 1;
    loadLevel(LEVELS[state.levelIndex]);
  } else {
    state.screen = 'campaign';
    return;
  }
  state.screen = 'play';
}

function startCampaign() {
  state.levelIndex = 0;
  state.totalStars = 0;
  loadLevel(LEVELS[0]);
  state.screen = 'play';
}

function startEndless() {
  loadLevel(endlessLevel(0, 9000));
  state.screen = 'play';
}

// --- input ---------------------------------------------------------------
const KEYS = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
window.addEventListener('keydown', (e) => {
  if (KEYS[e.code]) {
    e.preventDefault();
    state.walkQueue = [];
    tryMove(...KEYS[e.code]);
  } else if (e.code === 'Enter' || e.code === 'Space') {
    e.preventDefault();
    if (state.screen === 'title') startCampaign();
    else if (state.screen === 'win') nextLevel();
    else if (state.screen === 'campaign') startEndless();
  } else if (e.code === 'KeyR') {
    if (state.screen === 'campaign') startCampaign();
    else { loadLevel(state.level); state.screen = 'play'; }
  } else if (e.code === 'KeyN' && state.screen === 'play') {
    nextLevel();
  } else if (e.code === 'KeyE') {
    startEndless();
  } else if (e.code === 'KeyM') {
    setMuted(!isMuted());
    state.message = isMuted() ? 'Sound off.' : 'Sound on.';
  } else if (e.code === 'Digit1' || e.code === 'Digit2' || e.code === 'Digit3') {
    state.difficulty = DIFFICULTIES[Number(e.code.slice(-1)) - 1];
    loadLevel(state.level);
    state.screen = 'play';
    state.message = `Difficulty: ${state.difficulty.label}`;
  }
});

canvas.addEventListener('pointerdown', (e) => {
  if (state.screen === 'title') { startCampaign(); return; }
  if (state.screen === 'win') { nextLevel(); return; }
  if (state.screen === 'campaign') { startEndless(); return; }
  const rect = canvas.getBoundingClientRect();
  const px = ((e.clientX - rect.left) / rect.width) * W;
  const py = ((e.clientY - rect.top) / rect.height) * H;
  const { s, x: ox, y: oy } = mazeOrigin(state);
  const cx = Math.floor((px - ox) / s);
  const cy = Math.floor((py - oy) / s);
  const target = cellOf(cx, cy);
  if (!target) return;
  const { path } = bfs(state.maze, cellOf(state.player.x, state.player.y), target);
  if (path && path.length > 1) state.walkQueue = path.slice(1);
});

// --- screenshot staging ----------------------------------------------------
// ?shot=cover|docks|archive|win stages a real mid-run state (walked path,
// inked map, running clock) so screenshots show the game as it plays.
function stageShot(kind) {
  setMuted(true);
  const defs = { cover: LEVELS[2], docks: LEVELS[5], archive: LEVELS[11], win: LEVELS[2] };
  loadLevel(defs[kind] || LEVELS[2]);
  state.screen = 'play';
  state.showAll = true;
  const walkTo = (target) => {
    if (!target) return;
    // Recompute after thorn teleports so the staged walk stays honest.
    for (let guard = 0; guard < 6 && state.screen === 'play'; guard++) {
      if (state.player.x === target.x && state.player.y === target.y) return;
      const { path } = bfs(state.maze, cellOf(state.player.x, state.player.y), target);
      for (const cell of (path || []).slice(1)) {
        tryMove(cell.x - state.player.x, cell.y - state.player.y);
        if (state.screen !== 'play') break;
      }
    }
  };
  // A believable survey: well, key, a star, then toward the exit.
  walkTo(state.wells[0]);
  walkTo(state.keyCell);
  walkTo(state.stars[0]);
  walkTo(state.wells[1]);
  const { path } = bfs(state.maze, cellOf(state.player.x, state.player.y), state.exit);
  const partial = (path || []).slice(1, Math.max(2, Math.floor((path || []).length * 0.55)));
  for (const cell of partial) tryMove(cell.x - state.player.x, cell.y - state.player.y);
  state.elapsed = 75400;
  state.startedAt = performance.now() - state.elapsed;
  updateDerived();
  if (kind === 'win') {
    state.ink = state.inkMax;
    // Ink the rest of the route honestly, then step out.
    walkTo(state.exit);
    if (state.screen === 'play') {
      // Top up the map by walking to far corners until the seal breaks.
      const corners = [cellOf(0, 0), cellOf(state.maze.cols - 1, state.maze.rows - 1), cellOf(0, state.maze.rows - 1)];
      for (const corner of corners) {
        walkTo(corner);
        state.ink = state.inkMax;
        if (state.exitOpen) break;
      }
      walkTo(state.exit);
    }
  }
}

// --- main loop -------------------------------------------------------------
loadLevel(LEVELS[2]);
if (shot) stageShot(shot);

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  state.now = now;
  if (state.screen === 'play' && !shot) {
    state.elapsed += dt;
    state.timeText = fmtTime(state.elapsed);
    if (state.walkQueue.length) {
      state.walkTimer += dt;
      if (state.walkTimer > 110) {
        state.walkTimer = 0;
        const next = state.walkQueue.shift();
        tryMove(next.x - state.player.x, next.y - state.player.y);
      }
    }
  }
  draw(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
