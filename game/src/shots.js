// Starfall Surveyor — the staged screenshot scenes behind ?shot=.
// Each scene plays the real rules forward from a fresh world with a simple
// autopilot (steer at the next target, brake inside its ring, move on), so a
// frame is what a real game looks like and the same seed always gives the
// same frame. No scene cheats: fuel burns, the clock runs, the log fills.
import { STEP } from './config.js';
import { EVENT_OVER, EVENT_QUOTA } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 6;
const PLAY_SECONDS = 150;
const END_SECONDS = 302; // past the 300 s clock, so the settlement screen shows
const SAMPLE = 1 / 30;

/** Steer toward (tx, ty): thrust in the direction that closes the gap. */
function steerToward(state, tx, ty) {
  const ship = state.ship;
  const dx = tx - ship.x;
  const dy = ty - ship.y;
  const dist = Math.hypot(dx, dy);
  const keys = { up: false, down: false, left: false, right: false, boost: false, brake: false, scan: true };
  if (dist < 30) {
    keys.brake = true;
    return keys;
  }
  // Desired velocity toward the target, capped; thrust where velocity lags.
  const wantSpeed = Math.min(230, 40 + dist * 0.45);
  const wvx = (dx / dist) * wantSpeed;
  const wvy = (dy / dist) * wantSpeed;
  const dvx = wvx - ship.vx;
  const dvy = wvy - ship.vy;
  if (dvx > 18) keys.right = true;
  if (dvx < -18) keys.left = true;
  if (dvy > 18) keys.down = true;
  if (dvy < -18) keys.up = true;
  keys.boost = dist > 700 && state.fuel > 45;
  return keys;
}

/**
 * Pick the autopilot's next goal: the nearest undiscovered world, then the
 * richest discovered world still holding stock — unless fuel is low, in
 * which case Meridian Station comes first, because a surveyor who runs dry
 * between the stars does not come home.
 */
function pickGoal(state) {
  if (state.fuel < 40) return { x: 300, y: 900, id: 'station', radius: 0, dock: true };
  const ship = state.ship;
  let best = null;
  let bestScore = Infinity;
  for (const p of state.planets) {
    if (p.discovered && p.stockLeft <= 0) continue;
    const d = Math.hypot(p.x - ship.x, p.y - ship.y);
    const score = p.discovered ? d / 3 : d;
    if (score < bestScore) { bestScore = score; best = p; }
  }
  if (best) return best;
  return { x: 300, y: 900, id: 'station', radius: 0, dock: true };
}

function autopilot(state) {
  const goal = pickGoal(state);
  // Hold a standoff ring off the world's surface: close enough to scan and
  // harvest, far enough that the ship never sits on top of the planet.
  // At the station, hold just inside the dock ring instead.
  let tx = goal.x;
  let ty = goal.y;
  const ship = state.ship;
  const dx = ship.x - goal.x;
  const dy = ship.y - goal.y;
  const d = Math.hypot(dx, dy) || 1;
  if (goal.radius) {
    const hold = goal.radius + 42;
    tx = goal.x + (dx / d) * hold;
    ty = goal.y + (dy / d) * hold;
  } else if (goal.dock) {
    const hold = 80;
    tx = goal.x + (dx / d) * hold;
    ty = goal.y + (dy / d) * hold;
  }
  const keys = steerToward(state, tx, ty);
  // Never boost on a low tank.
  if (state.fuel < 60) keys.boost = false;
  return keys;
}

/**
 * Set `world` to the named scene and return the screen to draw and the best
 * score to show. start: title over a live chart. play: a mid-survey frame
 * with discoveries and credits on the board. end: the settlement screen.
 * `playSeconds` overrides the play scene's length, so a second play shot can
 * catch a later moment of the same survey.
 */
export function stageShot(name, world, playSeconds) {
  world.reset();
  if (name !== 'play' && name !== 'end') {
    // Let the chart drift for a few seconds behind the title card.
    world.state.screen = 'play';
    const idle = { up: false, down: false, left: false, right: false, boost: false, brake: false, scan: false };
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, idle);
    world.state.screen = 'title';
    world.state.timeLeft = 300;
    return { screen: SCREEN_TITLE, best: 0 };
  }
  world.state.screen = 'play';
  const limit = name === 'end' ? END_SECONDS : (playSeconds || PLAY_SECONDS);
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    events = world.step(STEP, autopilot(world.state));
    if (events & (EVENT_OVER | EVENT_QUOTA)) break;
  }
  const over = world.state.screen === 'over';
  return { screen: over ? SCREEN_OVER : SCREEN_PLAY, best: world.state.score };
}
