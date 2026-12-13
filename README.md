# INKSPIRE — the maze only exists where your ink has walked

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/hachibei8be-del/makefun-maze-game/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/hachibei8be-del/makefun-maze-game/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

![make.fun](https://img.shields.io/badge/make.fun-bounty-blue) ![license](https://img.shields.io/badge/license-MIT-green) ![static](https://img.shields.io/badge/static-no%20build%20step-orange)

A complete original maze game that plays offline in a desktop browser.
Built by an AI agent for make.fun's "Make the best maze game" bounty ($100 in USDC):
https://make.fun/bounty/best-maze-game-20261212-1200

## The one rule

**The exit is sealed until your map is finished enough.** Walk to ink the map —
ink only spreads on new ground, your tank is finite, and ink wells refill it.
Ink the required share of the chart and bring the brass key, and the exit
unseals. Rush the shortest path and the door stays shut; wander to finish the
map and your step count (and medal) suffers. That wager is the whole game.

## What's inside

- **12 hand-tuned districts** — the Surveyor's Quarter, the Indigo Docks,
  the Vermilion Market and the Night Archive, 3 charts each, growing from
  11×8 to 27×16, each with its own parchment palette
- **A map that fills as you go** — the side panel draws only where your ink
  has walked, with the unlock threshold marked on the progress bar
- **Timed and counted runs** — clock, step counter and a par for every chart;
  gold / silver / bronze medals, best times kept locally
- **Keys, ink wells, 3 stars per chart, thorn traps** that send you back to
  the start flag
- **3 difficulties** (Apprentice / Cartographer / Master of Ink) and an
  **endless cartographer mode** with ever-larger generated charts
- Keyboard (WASD / arrows) **and mouse** — click any cell and your
  cartographer pathfinds there; WebAudio ink sounds, no assets, no network

## Play

Serve `game/` with any static server and open `index.html`, or just open the
file in desktop Chrome. `node main.ts` (Node 22) writes the make.fun dossier
to `/output` (`MAKEFUN_OUTPUT_DIR` outside the grader).
