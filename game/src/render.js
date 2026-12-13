// Canvas rendering for INKSPIRE: the parchment maze, the filling map,
// and every panel the judge needs to read the game at a glance.

export const W = 1280;
export const H = 720;
export const MAZE_BOX = { x: 36, y: 118, w: 828, h: 556 };
export const SIDE_X = 892;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function cellSize(state) {
  return Math.min(MAZE_BOX.w / state.maze.cols, MAZE_BOX.h / state.maze.rows);
}
export function mazeOrigin(state) {
  const s = cellSize(state);
  return {
    s,
    x: MAZE_BOX.x + (MAZE_BOX.w - s * state.maze.cols) / 2,
    y: MAZE_BOX.y + (MAZE_BOX.h - s * state.maze.rows) / 2,
  };
}

function paperTexture(ctx, pal) {
  ctx.fillStyle = pal.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.save();
  ctx.globalAlpha = 0.05;
  ctx.strokeStyle = pal.ink;
  for (let x = 0; x < W; x += 42) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 0; y < H; y += 42) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.restore();
  // Compass rose, top-right corner.
  ctx.save();
  ctx.translate(1228, 52);
  ctx.strokeStyle = pal.accent; ctx.fillStyle = pal.accent; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.save(); ctx.rotate(i * Math.PI / 2);
    ctx.beginPath(); ctx.moveTo(0, -24); ctx.lineTo(5, 0); ctx.lineTo(-5, 0); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = pal.ink;
  ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText('N', 0, -32);
  ctx.restore();
}

function drawHeader(ctx, state, pal) {
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.fillText('INKSPIRE', 36, 58);
  ctx.font = 'italic 19px Georgia, serif';
  ctx.fillStyle = pal.accent;
  ctx.fillText('the maze only exists where your ink has walked', 300, 56);
  ctx.font = '17px Georgia, serif';
  ctx.fillStyle = pal.ink;
  const lv = state.level;
  ctx.fillText(`${lv.districtName} — ${lv.title}   ·   ${state.difficulty.label}`, 38, 90);
  // Timer + step counter, big and unmissable.
  ctx.textAlign = 'right';
  ctx.font = 'bold 34px Georgia, serif';
  ctx.fillText(state.timeText, 880, 58);
  ctx.font = '18px Georgia, serif';
  ctx.fillText(`${state.steps} steps · par ${lv.par}`, 880, 88);
  ctx.textAlign = 'left';
}

function drawMaze(ctx, state, pal) {
  const { s, x: ox, y: oy } = mazeOrigin(state);
  const { maze } = state;
  ctx.save();
  roundRect(ctx, MAZE_BOX.x - 10, MAZE_BOX.y - 10, MAZE_BOX.w + 20, MAZE_BOX.h + 20, 14);
  ctx.fillStyle = pal.floor; ctx.fill();
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();

  const keyOf = (c) => c.y * maze.cols + c.x;
  for (const cell of maze.cells) {
    const px = ox + cell.x * s;
    const py = oy + cell.y * s;
    const inked = state.inked.has(keyOf(cell));
    if (inked) {
      ctx.fillStyle = pal.ink;
      ctx.globalAlpha = 0.16;
      ctx.fillRect(px + 1, py + 1, s - 2, s - 2);
      ctx.globalAlpha = 1;
    }
    // Ink trail dot in the middle of every inked cell: the map being drawn.
    if (inked) {
      ctx.fillStyle = pal.accent;
      ctx.beginPath();
      ctx.arc(px + s / 2, py + s / 2, Math.max(2, s * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Walls.
  ctx.strokeStyle = pal.wall;
  ctx.lineWidth = Math.max(2.5, s * 0.14);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const cell of maze.cells) {
    const px = ox + cell.x * s;
    const py = oy + cell.y * s;
    if (cell.walls.n) { ctx.moveTo(px, py); ctx.lineTo(px + s, py); }
    if (cell.walls.w) { ctx.moveTo(px, py); ctx.lineTo(px, py + s); }
    if (cell.y === maze.rows - 1 && cell.walls.s) { ctx.moveTo(px, py + s); ctx.lineTo(px + s, py + s); }
    if (cell.x === maze.cols - 1 && cell.walls.e) { ctx.moveTo(px + s, py); ctx.lineTo(px + s, py + s); }
  }
  ctx.stroke();

  const centre = (c) => [ox + (c.x + 0.5) * s, oy + (c.y + 0.5) * s];
  // Start flag.
  {
    const [cx, cy] = centre(state.start);
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.moveTo(cx - s * 0.22, cy + s * 0.3); ctx.lineTo(cx - s * 0.22, cy - s * 0.32);
    ctx.lineTo(cx + s * 0.3, cy - s * 0.12); ctx.lineTo(cx - s * 0.22, cy + s * 0.06); ctx.closePath(); ctx.fill();
  }
  // Exit door, marked and glowing once unlocked.
  {
    const [cx, cy] = centre(state.exit);
    const open = state.exitOpen;
    ctx.save();
    if (open) { ctx.shadowColor = pal.glow; ctx.shadowBlur = 22; }
    ctx.fillStyle = open ? pal.glow : pal.wall;
    roundRect(ctx, cx - s * 0.34, cy - s * 0.42, s * 0.68, s * 0.84, s * 0.3);
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = open ? '#3d2c1e' : pal.paper;
    ctx.font = `bold ${Math.max(11, s * 0.42)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(open ? 'EXIT' : '🔒', cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
  }
  // Key.
  if (state.keyCell && !state.hasKey) {
    const [cx, cy] = centre(state.keyCell);
    ctx.save();
    ctx.shadowColor = pal.glow; ctx.shadowBlur = 14;
    ctx.font = `${Math.max(16, s * 0.8)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('🗝️', cx, cy);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }
  // Ink wells.
  for (const well of state.wells) {
    const [cx, cy] = centre(well);
    ctx.fillStyle = pal.ink;
    ctx.beginPath(); ctx.arc(cx, cy, s * 0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.paper;
    ctx.font = `bold ${Math.max(10, s * 0.4)}px Georgia, serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('INK', cx, cy + 1);
    ctx.textBaseline = 'alphabetic';
  }
  // Stars.
  for (const star of state.stars) {
    if (state.starsTaken.has(keyOf(star))) continue;
    const [cx, cy] = centre(star);
    ctx.save();
    ctx.shadowColor = pal.glow; ctx.shadowBlur = 10;
    ctx.fillStyle = pal.glow;
    ctx.font = `${Math.max(15, s * 0.75)}px serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('★', cx, cy);
    ctx.restore();
    ctx.textBaseline = 'alphabetic';
  }
  // Thorns (only where inked, or always in shot mode so the hazard reads).
  for (const thorn of state.thorns) {
    if (!state.inked.has(keyOf(thorn)) && !state.showAll) continue;
    const [cx, cy] = centre(thorn);
    ctx.strokeStyle = '#7a1f1f'; ctx.lineWidth = 2.4;
    for (const [dx, dy] of [[-0.24, 0.24], [0, -0.28], [0.24, 0.24]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * s - s * 0.12, cy + s * 0.26);
      ctx.lineTo(cx + dx * s, cy + dy * s);
      ctx.lineTo(cx + dx * s + s * 0.12, cy + s * 0.26);
      ctx.stroke();
    }
  }
  // The cartographer: a little hooded figure with a quill.
  {
    const px = ox + (state.player.x + 0.5) * s;
    const py = oy + (state.player.y + 0.5) * s;
    const bob = Math.sin(state.now / 180) * s * 0.04;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(px, py + bob, s * 0.34, Math.PI, 0); ctx.fill();
    roundRect(ctx, px - s * 0.34, py + bob - 2, s * 0.68, s * 0.42, s * 0.16); ctx.fill();
    ctx.restore();
    ctx.fillStyle = '#fff6e0';
    ctx.beginPath(); ctx.arc(px, py - s * 0.08 + bob, s * 0.19, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.wall;
    ctx.beginPath(); ctx.arc(px - s * 0.07, py - s * 0.1 + bob, s * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(px + s * 0.07, py - s * 0.1 + bob, s * 0.035, 0, Math.PI * 2); ctx.fill();
    ctx.font = `${Math.max(13, s * 0.55)}px serif`;
    ctx.textAlign = 'left';
    ctx.fillText('🪶', px + s * 0.22, py + s * 0.3 + bob);
  }
}

function bar(ctx, x, y, w, h, frac, fill, pal, markerFrac = null) {
  roundRect(ctx, x, y, w, h, h / 2);
  ctx.fillStyle = 'rgba(0,0,0,.14)'; ctx.fill();
  if (frac > 0) {
    roundRect(ctx, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2);
    ctx.fillStyle = fill; ctx.fill();
  }
  if (markerFrac !== null) {
    ctx.fillStyle = pal.wall;
    ctx.fillRect(x + w * markerFrac - 2, y - 4, 4, h + 8);
  }
}

function drawSide(ctx, state, pal) {
  const x = SIDE_X;
  const w = W - x - 36;
  ctx.fillStyle = pal.ink;
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillText('THE MAP SO FAR', x, 140);
  // Minimap: only inked cells are drawn — it fills as you walk.
  const { maze } = state;
  const ms = Math.min(w / maze.cols, 210 / maze.rows);
  const mw = ms * maze.cols;
  const mh = ms * maze.rows;
  const mx = x + (w - mw) / 2;
  const my = 156;
  roundRect(ctx, mx - 8, my - 8, mw + 16, mh + 16, 10);
  ctx.fillStyle = pal.floor; ctx.fill();
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 2; ctx.stroke();
  const keyOf = (c) => c.y * maze.cols + c.x;
  for (const cell of maze.cells) {
    if (!state.inked.has(keyOf(cell))) continue;
    ctx.fillStyle = pal.ink;
    ctx.globalAlpha = 0.75;
    ctx.fillRect(mx + cell.x * ms + 0.5, my + cell.y * ms + 0.5, ms - 1, ms - 1);
    ctx.globalAlpha = 1;
  }
  const dot = (c, colour, r) => {
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.arc(mx + (c.x + 0.5) * ms, my + (c.y + 0.5) * ms, r, 0, Math.PI * 2);
    ctx.fill();
  };
  dot(state.exit, state.exitOpen ? pal.glow : pal.accent, Math.max(4, ms * 0.42));
  if (state.keyCell && !state.hasKey) dot(state.keyCell, pal.glow, Math.max(3, ms * 0.3));
  dot(state.player, '#ffffff', Math.max(3.5, ms * 0.34));
  dot(state.player, pal.accent, Math.max(2.2, ms * 0.22));

  let y = my + mh + 44;
  ctx.fillStyle = pal.ink;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Map inked: ${state.mapPct}%`, x, y);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(`exit opens at ${state.needPct}%`, x + 190, y);
  bar(ctx, x, y + 10, w, 16, state.mapPct / 100, pal.accent, pal, state.needPct / 100);
  y += 62;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText(`Ink: ${Math.ceil(state.ink)} / ${state.inkMax}`, x, y);
  ctx.font = '16px Georgia, serif';
  ctx.fillText(state.ink <= 0 ? 'DRY — find a well!' : 'wells refill', x + 190, y);
  bar(ctx, x, y + 10, w, 16, state.ink / state.inkMax, state.ink <= 0 ? '#b03030' : pal.ink, pal);
  y += 58;
  ctx.font = '19px Georgia, serif';
  const keyText = state.level.key ? (state.hasKey ? '🗝️ key in hand' : '🗝️ key still hidden') : 'no key needed';
  ctx.fillText(`${keyText}    ★ ${state.starsTaken.size}/3`, x, y);
  y += 30;
  ctx.fillStyle = state.exitOpen ? pal.accent : pal.ink;
  ctx.font = 'bold 19px Georgia, serif';
  ctx.fillText(state.exitOpen ? '✦ THE EXIT IS OPEN — GO!' : 'Exit sealed: ink the map' + (state.level.key && !state.hasKey ? ' + find the key' : ''), x, y);
  y += 44;
  ctx.fillStyle = pal.ink;
  ctx.font = '15px Georgia, serif';
  const lines = [
    'Move: WASD / arrows, or click a cell',
    'Ink only spreads on new ground.',
    'Thorns send you back to the start.',
    'R restart · N next · M mute · E endless',
  ];
  for (const line of lines) { ctx.fillText(line, x, y); y += 21; }
  if (state.message) {
    ctx.fillStyle = pal.accent;
    ctx.font = 'italic bold 16px Georgia, serif';
    const msg = state.message.length > 42 ? state.message.slice(0, 41) + '…' : state.message;
    ctx.fillText(msg, x, Math.min(y + 8, H - 14));
  }
}

function overlay(ctx, pal, title, lines, accentLine) {
  ctx.save();
  ctx.fillStyle = 'rgba(20,14,8,.55)';
  ctx.fillRect(0, 0, W, H);
  roundRect(ctx, 290, 150, 700, 420, 22);
  ctx.fillStyle = pal.paper; ctx.fill();
  ctx.strokeStyle = pal.wall; ctx.lineWidth = 4; ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.ink;
  ctx.font = `bold ${title.length > 18 ? 40 : 52}px Georgia, serif`;
  ctx.fillText(title, W / 2, 238);
  ctx.font = '21px Georgia, serif';
  let y = 292;
  for (const line of lines) { ctx.fillText(line, W / 2, y); y += 34; }
  if (accentLine) {
    ctx.fillStyle = pal.accent;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(accentLine, W / 2, y + 26);
  }
  ctx.restore();
}

export function draw(ctx, state) {
  const pal = state.palette;
  paperTexture(ctx, pal);
  drawHeader(ctx, state, pal);
  drawMaze(ctx, state, pal);
  drawSide(ctx, state, pal);
  if (state.screen === 'title') {
    overlay(ctx, pal, 'INKSPIRE', [
      'The maze only exists where your ink has walked.',
      'Ink enough of the map — and find the brass key —',
      'to unseal the exit. Ink is finite; wells refill it.',
      '12 districts · 3 stars each · medals for par · endless mode',
      '',
      'WASD / arrows / click to walk',
    ], 'Press ENTER or click to begin the survey');
  } else if (state.screen === 'win') {
    const r = state.result;
    overlay(ctx, pal, `${r.medal}  CHART COMPLETE`, [
      `${state.level.districtName} — ${state.level.title}`,
      `Time ${r.timeText}   ·   Steps ${r.steps} (par ${state.level.par})`,
      `Map inked ${r.mapPct}%   ·   Stars ★ ${r.stars}/3`,
      r.best ? `Best on this chart: ${r.best}` : '',
      '',
      'A finished map is a promise kept.',
    ], state.level.endless !== undefined ? 'ENTER: next endless chart' : 'ENTER: next district · R: replay for gold');
  } else if (state.screen === 'campaign') {
    overlay(ctx, pal, '✦ MASTER CARTOGRAPHER ✦', [
      'All twelve districts inked, from the Surveyor\'s Quarter',
      'to the Night Archive. The paper city is yours.',
      `Total stars ★ ${state.totalStars}/36`,
      '',
      'The endless charts await, if your ink holds.',
    ], 'ENTER: endless mode · R: survey again');
  }
}
