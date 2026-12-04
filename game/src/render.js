// Starfall Surveyor — everything the player sees: the starfield, the planets,
// the ship and its thrust, the HUD with big readable numbers, the discovery
// log, the minimap, and the title and settlement screens. All drawn on one
// 2D canvas; no images, no fonts from the network.
import { MISSION, PLANETS, PRICES, SHIP, STATION, VIEW, WORLD } from './config.js';
import { distance, formatClock } from './world.js';

const FONT = "'Trebuchet MS', 'Segoe UI', Verdana, sans-serif";
const MONO = "'Consolas', 'Courier New', monospace";

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_OVER = 'over';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawPlanet(ctx, p, time) {
  const bob = Math.sin(time * 0.7 + p.x) * 2;
  const y = p.y + bob;
  // Atmosphere glow.
  const glow = ctx.createRadialGradient(p.x, y, p.radius * 0.6, p.x, y, p.radius * 1.7);
  glow.addColorStop(0, p.color + '44');
  glow.addColorStop(1, p.color + '00');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(p.x, y, p.radius * 1.7, 0, Math.PI * 2);
  ctx.fill();
  // Body with a terminator: light side, dark side.
  const body = ctx.createRadialGradient(
    p.x - p.radius * 0.4, y - p.radius * 0.45, p.radius * 0.15,
    p.x, y, p.radius,
  );
  body.addColorStop(0, p.color);
  body.addColorStop(0.75, p.color);
  body.addColorStop(1, p.dark);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(p.x, y, p.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface marks: craters and bands, placed by the planet's own seed.
  ctx.save();
  ctx.beginPath();
  ctx.arc(p.x, y, p.radius, 0, Math.PI * 2);
  ctx.clip();
  ctx.fillStyle = p.dark;
  ctx.globalAlpha = 0.55;
  const marks = 5;
  for (let i = 0; i < marks; i += 1) {
    const a = (p.x * 0.013 + i * 1.7) % (Math.PI * 2);
    const r = p.radius * (0.25 + ((i * 37) % 10) / 22);
    ctx.beginPath();
    ctx.arc(p.x + Math.cos(a) * r, y + Math.sin(a * 1.3) * r * 0.7, p.radius * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.25;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(p.x - p.radius, y - p.radius * 0.2, p.radius * 2, p.radius * 0.1);
  ctx.restore();
  // Rings for the gas giant.
  if (p.id === 'veil') {
    ctx.save();
    ctx.translate(p.x, y);
    ctx.rotate(-0.42);
    ctx.strokeStyle = '#d9c2f2';
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.7, p.radius * 0.42, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 0.4;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(0, 0, p.radius * 1.95, p.radius * 0.5, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }
  // Name tag under the planet, and its resource once scanned.
  ctx.font = `600 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(p.name.toUpperCase(), p.x, y + p.radius + 22);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = p.discovered ? '#9fe8b0' : '#8fa3c8';
  ctx.fillText(
    p.discovered ? `${p.resource} · ${Math.round(p.stockLeft)}${p.unit} left` : `${p.kind} — unscanned`,
    p.x, y + p.radius + 40,
  );
}

function drawShip(ctx, ship, time) {
  ctx.save();
  ctx.translate(ship.x, ship.y);
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flicker = 16 + Math.sin(time * 42) * 5 + (ship.boosting ? 10 : 0);
    const flame = ctx.createLinearGradient(-14, 0, -14 - flicker, 0);
    flame.addColorStop(0, '#ffe9a3');
    flame.addColorStop(0.5, '#ff9a3c');
    flame.addColorStop(1, 'rgba(255, 90, 40, 0)');
    ctx.fillStyle = flame;
    ctx.beginPath();
    ctx.moveTo(-12, -5);
    ctx.lineTo(-14 - flicker, 0);
    ctx.lineTo(-12, 5);
    ctx.closePath();
    ctx.fill();
  }
  // Hull: a swept survey cutter, nose to the right.
  const hull = ctx.createLinearGradient(-16, 0, 18, 0);
  hull.addColorStop(0, '#7d8aa5');
  hull.addColorStop(0.6, '#dfe7f5');
  hull.addColorStop(1, '#aebad0');
  ctx.fillStyle = hull;
  ctx.beginPath();
  ctx.moveTo(19, 0);
  ctx.lineTo(-8, -11);
  ctx.lineTo(-15, -6);
  ctx.lineTo(-15, 6);
  ctx.lineTo(-8, 11);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#2c3e5e';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Cockpit and survey dish.
  ctx.fillStyle = '#59d6ff';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c8d6ea';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-6, -8);
  ctx.lineTo(-13, -14);
  ctx.moveTo(-6, 8);
  ctx.lineTo(-13, 14);
  ctx.stroke();
  ctx.restore();
}

function drawStation(ctx, time) {
  const pulse = 0.5 + Math.sin(time * 2) * 0.2;
  ctx.save();
  ctx.translate(STATION.x, STATION.y);
  ctx.strokeStyle = `rgba(120, 220, 255, ${0.35 + pulse * 0.3})`;
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 7]);
  ctx.beginPath();
  ctx.arc(0, 0, STATION.dockRange, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#233654';
  ctx.strokeStyle = '#8fb8e8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.strokeStyle = '#cfe6ff';
  ctx.beginPath();
  ctx.arc(0, 0, STATION.radius * 0.62, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.fill();
  for (let i = 0; i < 4; i += 1) {
    const a = (i * Math.PI) / 2 + time * 0.15;
    ctx.fillStyle = '#9fc4ee';
    ctx.fillRect(Math.cos(a) * STATION.radius - 4, Math.sin(a) * STATION.radius - 4, 8, 8);
  }
  ctx.restore();
  ctx.font = `600 15px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#eef3ff';
  ctx.fillText('MERIDIAN STATION', STATION.x, STATION.y + STATION.radius + 24);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('dock here to refuel', STATION.x, STATION.y + STATION.radius + 42);
}

function drawAsteroid(ctx, rock) {
  ctx.save();
  ctx.translate(rock.x, rock.y);
  ctx.rotate(rock.angle);
  ctx.fillStyle = '#6d6a63';
  ctx.strokeStyle = '#3f3d38';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    const r = rock.radius * rock.bumps[i];
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#8a877f';
  ctx.beginPath();
  ctx.arc(-rock.radius * 0.25, -rock.radius * 0.2, rock.radius * 0.22, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function bar(ctx, x, y, w, h, fraction, fill, label, valueText) {
  ctx.fillStyle = 'rgba(8, 14, 28, 0.72)';
  roundRect(ctx, x, y, w, h, 5);
  ctx.fill();
  ctx.fillStyle = fill;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, fraction))), h - 4, 4);
  ctx.fill();
  ctx.font = `600 12px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#dfe7f5';
  ctx.fillText(label, x + 8, y + h / 2 + 4);
  ctx.textAlign = 'right';
  ctx.fillText(valueText, x + w - 8, y + h / 2 + 4);
}

function drawHud(ctx, s, time) {
  // Top bar: the numbers that matter, big and readable.
  ctx.fillStyle = 'rgba(6, 10, 22, 0.78)';
  ctx.fillRect(0, 0, VIEW.width, 64);
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.35)';
  ctx.beginPath();
  ctx.moveTo(0, 64);
  ctx.lineTo(VIEW.width, 64);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `700 30px ${MONO}`;
  ctx.fillText(`${Math.round(s.credits)} cr`, 18, 42);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText(`QUOTA ${MISSION.quotaCredits} cr`, 18, 58);
  ctx.font = `700 26px ${MONO}`;
  ctx.fillStyle = s.timeLeft < 60 ? '#ff7a6e' : '#eef3ff';
  ctx.fillText(formatClock(s.timeLeft), 250, 40);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('TIME LEFT', 250, 58);
  ctx.font = `700 22px ${MONO}`;
  ctx.fillStyle = '#9fe8b0';
  ctx.fillText(`${s.discovered}/7`, 400, 38);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('WORLDS FOUND', 400, 58);
  ctx.font = `700 22px ${MONO}`;
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(`SCORE ${s.score}`, 560, 38);
  ctx.font = `600 12px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('BEST ' + s.best, 560, 58);
  bar(ctx, 780, 14, 200, 20, s.fuel / 100, s.fuel < 25 ? '#ff7a6e' : '#59d6ff', 'FUEL', `${Math.round(s.fuel)}%`);
  bar(ctx, 780, 40, 200, 20, s.hull / 100, s.hull < 30 ? '#ff7a6e' : '#9fe8b0', 'HULL', `${Math.round(s.hull)}%`);
  ctx.textAlign = 'right';
  ctx.font = `600 13px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('WASD thrust · Shift boost · Space brake', VIEW.width - 18, 30);
  ctx.fillText('Click a planet to set course · E scan', VIEW.width - 18, 50);

  // Discovery log, bottom right.
  const logW = 430;
  const logH = 24 + s.log.length * 19;
  const logX = VIEW.width - logW - 14;
  const logY = VIEW.height - logH - 14;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.78)';
  roundRect(ctx, logX, logY, logW, logH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.35)';
  roundRect(ctx, logX, logY, logW, logH, 8);
  ctx.stroke();
  ctx.textAlign = 'left';
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText('— DISCOVERY LOG —', logX + 12, logY + 18);
  ctx.font = `12px ${MONO}`;
  s.log.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : '#b9c6dd';
    ctx.fillText(line.slice(0, 52), logX + 12, logY + 40 + i * 19);
  });

  // Minimap, bottom left: the whole chart at a glance.
  const mapW = 220;
  const mapH = 152;
  const mapX = 14;
  const mapY = VIEW.height - mapH - 14;
  ctx.fillStyle = 'rgba(6, 10, 22, 0.78)';
  roundRect(ctx, mapX, mapY, mapW, mapH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(140, 170, 220, 0.35)';
  roundRect(ctx, mapX, mapY, mapW, mapH, 8);
  ctx.stroke();
  const sx = mapW / WORLD.width;
  const sy = mapH / WORLD.height;
  ctx.fillStyle = '#8fb8e8';
  ctx.beginPath();
  ctx.arc(mapX + STATION.x * sx, mapY + STATION.y * sy, 3.5, 0, Math.PI * 2);
  ctx.fill();
  for (const p of s.planets) {
    ctx.fillStyle = p.discovered ? p.color : '#5a6b8c';
    ctx.beginPath();
    ctx.arc(mapX + p.x * sx, mapY + p.y * sy, p.discovered ? 5 : 3.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + s.ship.x * sx, mapY + s.ship.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mapX + s.ship.x * sx, mapY + s.ship.y * sy, 7, 0, Math.PI * 2);
  ctx.stroke();
  ctx.font = `600 11px ${FONT}`;
  ctx.fillStyle = '#8fa3c8';
  ctx.fillText('STAR CHART', mapX + 8, mapY + 14);

  // Scan progress above the ship.
  if (s.scanningId && s.scanProgress > 0) {
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#9fe8b0';
    ctx.fillText(`SCANNING… ${Math.round(s.scanProgress * 100)}%`, s.ship.x, s.ship.y - 34);
  }
  // Harvest readout while lifting ore.
  const near = s.planets.find((p) => p.discovered && distance(s.ship.x, s.ship.y, p.x, p.y) - p.radius < SHIP.harvestRange);
  if (near) {
    const rate = Math.round(near.yieldPerSecond * PRICES[near.resource]);
    ctx.font = `700 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd76a';
    ctx.fillText(`HARVESTING ${near.resource.toUpperCase()}  +${rate} cr/s`, s.ship.x, s.ship.y - 34);
  }
  // Banner across the middle.
  if (s.bannerTime > 0 && s.banner) {
    ctx.font = `800 30px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = 'rgba(255, 215, 106, 0.95)';
    ctx.fillText(s.banner, VIEW.width / 2, 130);
  }
  if (s.hitFlash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${s.hitFlash * 0.5})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}

function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.82)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 58px ${FONT}`;
  ctx.fillText('STARFALL SURVEYOR', VIEW.width / 2, 150);
  ctx.fillStyle = '#eef3ff';
  ctx.font = `22px ${FONT}`;
  ctx.fillText('Seven worlds. One ship. Five minutes on the clock.', VIEW.width / 2, 195);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#b9c6dd';
  ctx.fillText('Fly the survey cutter Kestrel across the chart. Scan each world to learn what it holds,', VIEW.width / 2, 250);
  ctx.fillText('then harvest it for credits. Reach 1,200 cr before the clock runs out — and mind the rocks.', VIEW.width / 2, 276);
  ctx.fillText('Dock at Meridian Station to refuel. Drifting fuel pods help too.', VIEW.width / 2, 302);
  ctx.fillStyle = '#9fe8b0';
  ctx.font = `600 18px ${FONT}`;
  ctx.fillText('WASD / arrows — thrust      Shift — boost      Space — brake', VIEW.width / 2, 360);
  ctx.fillText('Click a planet — set course      E — scan (hold near a world)', VIEW.width / 2, 388);
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('Press ENTER to launch', VIEW.width / 2, 450);
  if (s.best > 0) {
    ctx.fillStyle = '#8fa3c8';
    ctx.font = `16px ${FONT}`;
    ctx.fillText(`Best survey so far: ${s.best} points`, VIEW.width / 2, 490);
  }
  ctx.fillStyle = '#5a6b8c';
  ctx.font = `13px ${FONT}`;
  ctx.fillText('An original game — no borrowed art, names or music.', VIEW.width / 2, 660);
}

function drawOver(ctx, s) {
  ctx.fillStyle = 'rgba(4, 8, 18, 0.86)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = s.won ? '#9fe8b0' : '#ff9a8a';
  ctx.font = `800 52px ${FONT}`;
  ctx.fillText(s.won ? 'SURVEY COMPLETE' : 'SURVEY ENDED', VIEW.width / 2, 150);
  ctx.fillStyle = '#eef3ff';
  ctx.font = `20px ${FONT}`;
  ctx.fillText(s.overReason, VIEW.width / 2, 195);
  ctx.font = `700 30px ${MONO}`;
  ctx.fillStyle = '#ffd76a';
  ctx.fillText(`SCORE ${s.score}`, VIEW.width / 2, 265);
  ctx.font = `20px ${MONO}`;
  ctx.fillStyle = '#eef3ff';
  ctx.fillText(`${Math.round(s.credits)} cr banked   ·   ${s.discovered}/7 worlds found   ·   ${Math.round(s.harvestedTotal)} units lifted`, VIEW.width / 2, 310);
  ctx.font = `16px ${FONT}`;
  ctx.fillStyle = '#b9c6dd';
  ctx.fillText('Best survey: ' + s.best + ' points', VIEW.width / 2, 345);
  const found = s.planets.filter((p) => p.discovered);
  if (found.length > 0) {
    ctx.font = `600 16px ${FONT}`;
    ctx.fillStyle = '#9fe8b0';
    ctx.fillText('Worlds surveyed: ' + found.map((p) => p.name).join('  ·  '), VIEW.width / 2, 395);
  }
  ctx.fillStyle = '#ffd76a';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillText('Press R to survey again', VIEW.width / 2, 470);
}

// The camera keeps the ship centred, clamped to the chart's edges.
export function cameraFor(s) {
  const cam = {
    x: s.ship.x - VIEW.width / 2,
    y: s.ship.y - VIEW.height / 2,
  };
  cam.x = Math.max(0, Math.min(WORLD.width - VIEW.width, cam.x));
  cam.y = Math.max(0, Math.min(WORLD.height - VIEW.height, cam.y));
  return cam;
}

export function render(ctx, world, time) {
  const s = world.state;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  const bg = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  bg.addColorStop(0, '#060a18');
  bg.addColorStop(1, '#0d1530');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  const cam = cameraFor(s);
  ctx.save();
  ctx.translate(-cam.x, -cam.y);
  // Stars.
  for (const star of s.stars) {
    const a = 0.35 + 0.55 * Math.abs(Math.sin(time * 0.8 + star.twinkle));
    ctx.globalAlpha = a;
    ctx.fillStyle = star.warm ? '#ffd9a3' : '#dfe7f5';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A faint nebula wash, two soft blobs in world space.
  const neb = ctx.createRadialGradient(1900, 500, 50, 1900, 500, 620);
  neb.addColorStop(0, 'rgba(120, 80, 200, 0.16)');
  neb.addColorStop(1, 'rgba(120, 80, 200, 0)');
  ctx.fillStyle = neb;
  ctx.fillRect(1280, -120, 1240, 1240);
  const neb2 = ctx.createRadialGradient(500, 1500, 50, 500, 1500, 520);
  neb2.addColorStop(0, 'rgba(40, 140, 180, 0.14)');
  neb2.addColorStop(1, 'rgba(40, 140, 180, 0)');
  ctx.fillStyle = neb2;
  ctx.fillRect(-20, 980, 1040, 1040);

  // Nav target route line.
  if (s.targetId) {
    const target = s.planets.find((p) => p.id === s.targetId) || (s.targetId === 'station' ? STATION : null);
    if (target) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 215, 106, 0.65)';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(s.ship.x, s.ship.y);
      ctx.lineTo(target.x, target.y);
      ctx.stroke();
      ctx.restore();
      const d = Math.round(distance(s.ship.x, s.ship.y, target.x, target.y));
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd76a';
      ctx.fillText(`${d} km`, (s.ship.x + target.x) / 2, (s.ship.y + target.y) / 2 - 10);
    }
  }

  drawStation(ctx, time);
  for (const p of s.planets) drawPlanet(ctx, p, time);
  for (const rock of s.asteroids) drawAsteroid(ctx, rock);
  // Fuel pods.
  for (const pod of s.pods) {
    if (pod.taken) continue;
    const pulse = 1 + Math.sin(pod.pulse * 3) * 0.15;
    ctx.save();
    ctx.translate(pod.x, pod.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#59d6ff';
    ctx.strokeStyle = '#dfe7f5';
    ctx.lineWidth = 2;
    roundRect(ctx, -11, -11, 22, 22, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#06222e';
    ctx.font = `800 14px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('F', 0, 5);
    ctx.restore();
  }
  // Trail, then the ship on top.
  for (const t of s.trail) {
    ctx.globalAlpha = t.life * 0.5;
    ctx.fillStyle = '#ff9a3c';
    ctx.beginPath();
    ctx.arc(t.x, t.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  drawShip(ctx, s.ship, time);
  ctx.restore();

  // Screen-space overlays.
  if (s.screen === 'play' || s.screen === 'over') drawHud(ctx, s, time);
  if (s.screen === 'title') drawTitle(ctx, s);
  if (s.screen === 'over') drawOver(ctx, s);
}

// Convert a screen point (as the pointer gives it) into world coordinates,
// so a click can pick a planet or the station.
export function screenToWorld(s, sx, sy) {
  const cam = cameraFor(s);
  return { x: sx + cam.x, y: sy + cam.y };
}
