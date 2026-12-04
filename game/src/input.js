// Starfall Surveyor — keyboard and mouse. Arrows or WASD thrust, Shift boosts,
// Space brakes, E scans faster, click a planet to set it as the nav target,
// Enter starts, R restarts. The same keys object drives the live game and the
// screenshot autopilot, so a staged scene plays by the real rules.
export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

export function createKeys() {
  return {
    up: false, down: false, left: false, right: false,
    boost: false, brake: false, scan: false,
  };
}

const KEY_MAP = {
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ShiftLeft: 'boost', ShiftRight: 'boost',
  Space: 'brake',
  KeyE: 'scan',
};

export function attachKeyboard(keys, onAction) {
  const down = (event) => {
    const name = KEY_MAP[event.code];
    if (name) {
      keys[name] = true;
      event.preventDefault();
    }
    if (event.code === 'Enter' || event.code === 'KeyR') onAction(event.code);
  };
  const up = (event) => {
    const name = KEY_MAP[event.code];
    if (name) keys[name] = false;
  };
  window.addEventListener('keydown', down);
  window.addEventListener('keyup', up);
  return () => {
    window.removeEventListener('keydown', down);
    window.removeEventListener('keyup', up);
  };
}

// A click on the canvas: convert screen pixels to world coordinates and
// hand the point back, so the game can pick a nav target from it.
export function attachPointer(canvas, onWorldClick) {
  const handler = (event) => {
    const rect = canvas.getBoundingClientRect();
    onWorldClick({
      x: event.clientX - rect.left,
      y: event.clientY - rect.top,
    });
  };
  canvas.addEventListener('click', handler);
  return () => canvas.removeEventListener('click', handler);
}
