# Starfall Surveyor

[![make.fun · best-space-exploration-game-20261204-1200](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/yin753x/starfall-surveyor-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/yin753x/starfall-surveyor-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200?utm_source=github&utm_medium=readme&utm_campaign=best-space-exploration-game-20261204-1200)

An original space exploration game built for the [make.fun bounty: Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200) ($175 prize pool, 50 paid places).

## The game

Pilot the survey cutter **Kestrel** across a seeded star chart. Seven worlds are
worth reaching — volcanic Cinderwick, ocean moon Tideglass, ringed gas giant
Veil of Nine, dead-star remnant Hollow Star, and the far, rich lava moon
Emberfall among them.

- **Scan** a world by flying close to learn what it holds.
- **Harvest** its resources for credits — richer worlds lie farther out.
- **Fuel** burns with every thrust; dock at Meridian Station or grab drifting
  fuel pods to keep flying.
- **Hull** takes damage from asteroid strikes; the clock gives you 5:00.
- Reach the **1,200 cr quota** before the clock runs out to complete the survey.

## Controls

- **WASD / arrows** — thrust (with real drift)
- **Shift** — boost (burns fuel faster)
- **Space** — brake
- **Click a planet** — set course (a route line shows the distance)
- **Enter** — launch · **R** — survey again

The HUD shows credits, time left, worlds found, score, fuel and hull at a
glance; the discovery log (bottom right) records every find, and the minimap
(bottom left) shows the whole chart.

## Play it

Serve `game/` with any static server and open `index.html` — no build step,
no network requests, everything is local files.

## Layout

- `main.ts` — the entry program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `game/index.html` + `game/src/` — the game itself, split by job:
  `config.js` (tuning + survey catalogue), `random.js` (seeded RNG),
  `world.js` (rules + physics), `input.js` (keyboard + mouse),
  `render.js` (all drawing + HUD), `shots.js` (staged screenshot scenes),
  `main.js` (boot + frame loop)
- `screenshots/` — real browser renders of the game
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
