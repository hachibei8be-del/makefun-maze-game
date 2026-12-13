// Seeded maze generation and pathfinding for INKSPIRE.
// A maze is a grid of cells; each cell stores its four walls. Generation is a
// recursive-backtracker with extra loops knocked through, so the cartographer
// always has a choice of routes (and a reason to spend ink on both).

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export const DIRS = [
  { dx: 0, dy: -1, wall: 'n', opp: 's', name: 'north' },
  { dx: 1, dy: 0, wall: 'e', opp: 'w', name: 'east' },
  { dx: 0, dy: 1, wall: 's', opp: 'n', name: 'south' },
  { dx: -1, dy: 0, wall: 'w', opp: 'e', name: 'west' },
];

export function generateMaze(cols, rows, seed, loopChance = 0.08) {
  const rng = makeRng(seed);
  const cells = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      cells.push({ x, y, walls: { n: true, e: true, s: true, w: true }, seen: false });
    }
  }
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows) ? null : cells[y * cols + x];
  const stack = [at(0, rows - 1)];
  stack[0].seen = true;
  while (stack.length) {
    const cur = stack[stack.length - 1];
    const options = DIRS
      .map((d) => ({ d, next: at(cur.x + d.dx, cur.y + d.dy) }))
      .filter((o) => o.next && !o.next.seen);
    if (!options.length) { stack.pop(); continue; }
    const { d, next } = options[Math.floor(rng() * options.length)];
    cur.walls[d.wall] = false;
    next.walls[d.opp] = false;
    next.seen = true;
    stack.push(next);
  }
  // Knock through a few extra walls so routes loop instead of dead-ending.
  for (const cell of cells) {
    for (const d of DIRS) {
      const next = at(cell.x + d.dx, cell.y + d.dy);
      if (next && cell.walls[d.wall] && rng() < loopChance) {
        cell.walls[d.wall] = false;
        next.walls[d.opp] = false;
      }
    }
  }
  return { cols, rows, cells, at };
}

export function neighbours(maze, cell) {
  const out = [];
  for (const d of DIRS) {
    if (cell.walls[d.wall]) continue;
    const next = maze.at(cell.x + d.dx, cell.y + d.dy);
    if (next) out.push(next);
  }
  return out;
}

// Breadth-first distances from a cell; also yields the shortest path to a target.
export function bfs(maze, from, to = null) {
  const key = (c) => c.y * maze.cols + c.x;
  const dist = new Map([[key(from), 0]]);
  const prev = new Map();
  const queue = [from];
  while (queue.length) {
    const cur = queue.shift();
    if (to && cur === to) break;
    for (const next of neighbours(maze, cur)) {
      if (!dist.has(key(next))) {
        dist.set(key(next), dist.get(key(cur)) + 1);
        prev.set(key(next), cur);
        queue.push(next);
      }
    }
  }
  let path = null;
  if (to && dist.has(key(to))) {
    path = [];
    let cur = to;
    while (cur) { path.unshift(cur); cur = prev.get(key(cur)); }
  }
  return { dist, path };
}

// Pick spread-out feature cells (key, wells, stars, thorns) away from start/exit.
export function scatter(maze, rng, count, forbidden, minDistFromStart, distFromStart) {
  const key = (c) => c.y * maze.cols + c.x;
  const pool = maze.cells.filter((c) =>
    !forbidden.has(key(c)) && (distFromStart.get(key(c)) || 0) >= minDistFromStart);
  const picked = [];
  while (picked.length < count && pool.length) {
    const i = Math.floor(rng() * pool.length);
    const cell = pool.splice(i, 1)[0];
    picked.push(cell);
    forbidden.add(key(cell));
  }
  return picked;
}
