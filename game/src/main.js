// Starfall Surveyor — boot and the frame loop. Owns the canvas, the clock,
// the click-to-navigate target and the little WebAudio blips; the world owns
// the rules and render.js owns the drawing.
import { STEP, VIEW } from './config.js';
import { World, EVENT_DISCOVERED, EVENT_HIT, EVENT_POD, EVENT_QUOTA } from './world.js';
import { render, screenToWorld, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { attachKeyboard, attachPointer, createKeys } from './input.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '7');
const shotName = params.get('shot');
const shotDuration = Number(params.get('dur') || '0') || undefined;
const world = new World(seed);
const keys = createKeys();

let audio = null;
function blip(freq, seconds, type = 'sine', gain = 0.05) {
  try {
    if (!audio) audio = new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state === 'suspended') void audio.resume();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + seconds);
    osc.connect(amp);
    amp.connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + seconds);
  } catch {
    // Sound is garnish; a browser without audio still plays.
  }
}

function onEvents(events) {
  if (events & EVENT_DISCOVERED) blip(880, 0.25, 'sine', 0.06);
  if (events & EVENT_POD) blip(660, 0.18, 'triangle', 0.06);
  if (events & EVENT_QUOTA) { blip(523, 0.2, 'sine', 0.07); setTimeout(() => blip(784, 0.3, 'sine', 0.07), 160); }
  if (events & EVENT_HIT) blip(110, 0.22, 'sawtooth', 0.08);
}

function onAction(code) {
  const s = world.state;
  if (code === 'Enter' && s.screen === SCREEN_TITLE) {
    world.start();
    blip(440, 0.15, 'sine', 0.06);
  }
  if (code === 'KeyR' && s.screen === SCREEN_OVER) {
    world.restart();
    blip(440, 0.15, 'sine', 0.06);
  }
}

attachKeyboard(keys, onAction);
attachPointer(canvas, (point) => {
  const s = world.state;
  if (s.screen !== SCREEN_PLAY) return;
  const w = screenToWorld(s, point.x, point.y);
  // Click a planet to set course; click the station to head home.
  let best = null;
  let bestDist = Infinity;
  for (const p of s.planets) {
    const d = Math.hypot(w.x - p.x, w.y - p.y);
    if (d < p.radius + 26 && d < bestDist) { bestDist = d; best = p; }
  }
  if (!best && Math.hypot(w.x - 300, w.y - 900) < 90) best = { id: 'station', name: 'Meridian Station' };
  if (best) {
    s.targetId = best.id;
    world.setBanner(`COURSE SET — ${best.name.toUpperCase()}`);
    blip(700, 0.1, 'sine', 0.05);
  } else {
    s.targetId = null;
  }
});

// Staged scenes (?shot=start|play|end) draw one fixed frame for screenshots.
if (shotName) {
  const staged = stageShot(shotName, world, shotDuration);
  world.state.best = staged.best;
  render(ctx, world, 0);
  window.__shotReady = true;
} else {
  let last = performance.now();
  let accumulator = 0;
  let elapsed = 0;
  function frame(now) {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    accumulator += dt;
    while (accumulator >= STEP) {
      accumulator -= STEP;
      const events = world.step(STEP, keys);
      onEvents(events);
    }
    elapsed += dt;
    render(ctx, world, elapsed);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
