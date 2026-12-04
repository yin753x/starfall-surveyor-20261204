// Starfall Surveyor — the world: ship physics, planets, scanning, harvest,
// fuel, hull, the mission clock and the discovery log. No drawing here.
import {
  ASTEROIDS, FUEL_PODS, LOG_CAPACITY, MISSION, PLANETS, PRICES,
  SHIP, STAR_COUNT, STATION, WORLD,
} from './config.js';
import { mulberry32, range } from './random.js';

export const EVENT_NONE = 0;
export const EVENT_DISCOVERED = 1;
export const EVENT_HARVESTED = 2;
export const EVENT_HIT = 4;
export const EVENT_REFUEL = 8;
export const EVENT_POD = 16;
export const EVENT_OVER = 32;
export const EVENT_QUOTA = 64;

export function formatClock(seconds) {
  const left = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(left / 60);
  const s = left % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function distance(ax, ay, bx, by) {
  return Math.hypot(ax - bx, ay - by);
}

function makeStars(rng) {
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: rng() * WORLD.width,
      y: rng() * WORLD.height,
      size: 0.6 + rng() * 1.7,
      twinkle: rng() * Math.PI * 2,
      warm: rng() < 0.25,
    });
  }
  return stars;
}

function makeAsteroids(rng) {
  const rocks = [];
  for (let i = 0; i < ASTEROIDS; i += 1) {
    let x = 0;
    let y = 0;
    let clear = false;
    while (!clear) {
      x = range(rng, 80, WORLD.width - 80);
      y = range(rng, 80, WORLD.height - 80);
      clear = distance(x, y, STATION.x, STATION.y) > 320
        && PLANETS.every((p) => distance(x, y, p.x, p.y) > p.radius + 130);
    }
    rocks.push({
      x, y, radius: range(rng, 12, 30),
      vx: range(rng, -14, 14), vy: range(rng, -12, 12),
      spin: range(rng, -0.6, 0.6), angle: rng() * Math.PI * 2,
      bumps: [0.8, 1.15, 0.9, 1.2, 0.85, 1.05, 0.95, 1.1].map((b) => b * (0.9 + rng() * 0.2)),
    });
  }
  return rocks;
}

function makePods(rng) {
  const pods = [];
  for (let i = 0; i < FUEL_PODS; i += 1) {
    let x = 0;
    let y = 0;
    let clear = false;
    while (!clear) {
      x = range(rng, 120, WORLD.width - 120);
      y = range(rng, 120, WORLD.height - 120);
      clear = distance(x, y, STATION.x, STATION.y) > 260
        && PLANETS.every((p) => distance(x, y, p.x, p.y) > p.radius + 90);
    }
    pods.push({ x, y, taken: false, pulse: rng() * Math.PI * 2 });
  }
  return pods;
}

export class World {
  constructor(seed) {
    this.seed = seed;
    this.reset();
  }

  reset() {
    const rng = mulberry32(this.seed);
    this.state = {
      screen: 'title',
      time: 0,
      timeLeft: MISSION.durationSeconds,
      credits: 0,
      fuel: MISSION.startFuel,
      hull: MISSION.startHull,
      discovered: 0,
      harvestedTotal: 0,
      score: 0,
      best: 0,
      over: false,
      won: false,
      overReason: '',
      ship: {
        x: STATION.x, y: STATION.y + 120, vx: 0, vy: 0,
        angle: -Math.PI / 2, thrusting: false, boosting: false,
      },
      planets: PLANETS.map((p) => ({
        ...p, discovered: false, stockLeft: p.stock, harvested: 0, scanned: false,
      })),
      asteroids: makeAsteroids(rng),
      pods: makePods(rng),
      stars: makeStars(rng),
      log: [],
      targetId: null,
      scanProgress: 0,
      scanningId: null,
      hitFlash: 0,
      hitCooldown: 0,
      banner: '',
      bannerTime: 0,
      trail: [],
    };
    this.logLine('Survey ship Kestrel ready at Meridian Station.');
    this.logLine('Chart holds 7 worlds. Reach the quota of 1,200 cr before the clock runs out.');
  }

  logLine(text) {
    const stamp = formatClock(this.state.timeLeft);
    this.state.log.unshift(`[${stamp}] ${text}`);
    if (this.state.log.length > LOG_CAPACITY) this.state.log.length = LOG_CAPACITY;
  }

  setBanner(text) {
    this.state.banner = text;
    this.state.bannerTime = 2.6;
  }

  start() {
    if (this.state.screen !== 'title') return;
    this.state.screen = 'play';
    this.logLine('Launch! Thrusters hot. Good hunting, Surveyor.');
  }

  restart() {
    const best = Math.max(this.state.best, this.state.score);
    this.reset();
    this.state.best = best;
    this.state.screen = 'play';
    this.logLine('New survey launched. The chart is the same; the route is yours.');
  }

  nearestPlanet() {
    const { ship } = this.state;
    let best = null;
    let bestDist = Infinity;
    for (const p of this.state.planets) {
      const d = distance(ship.x, ship.y, p.x, p.y) - p.radius;
      if (d < bestDist) { bestDist = d; best = p; }
    }
    return { planet: best, gap: bestDist };
  }

  dockedAtStation() {
    const { ship } = this.state;
    return distance(ship.x, ship.y, STATION.x, STATION.y) < STATION.dockRange;
  }

  // One fixed step. `keys` holds the held movement keys; `dt` is seconds.
  // Returns an event bitmask for the caller (sound, flashes).
  step(dt, keys) {
    const s = this.state;
    if (s.screen !== 'play') return EVENT_NONE;
    let events = EVENT_NONE;
    s.time += dt;
    s.timeLeft -= dt;
    if (s.bannerTime > 0) s.bannerTime -= dt;
    if (s.hitFlash > 0) s.hitFlash -= dt;
    if (s.hitCooldown > 0) s.hitCooldown -= dt;

    const ship = s.ship;
    const thrusting = keys.up || keys.down || keys.left || keys.right;
    const boosting = thrusting && keys.boost && s.fuel > 0;
    ship.thrusting = thrusting;
    ship.boosting = boosting;

    let ax = 0;
    let ay = 0;
    if (keys.up) ay -= 1;
    if (keys.down) ay += 1;
    if (keys.left) ax -= 1;
    if (keys.right) ax += 1;
    if (ax !== 0 || ay !== 0) {
      const len = Math.hypot(ax, ay);
      const power = SHIP.thrust * (boosting ? SHIP.boostMultiplier : 1);
      ax = (ax / len) * power;
      ay = (ay / len) * power;
      ship.angle = Math.atan2(ay, ax);
      s.fuel = Math.max(0, s.fuel - (boosting ? SHIP.boostBurn : SHIP.fuelBurn) * dt);
    }
    if (keys.brake) {
      ship.vx *= Math.max(0, 1 - 3.2 * dt);
      ship.vy *= Math.max(0, 1 - 3.2 * dt);
      s.fuel = Math.max(0, s.fuel - SHIP.brakeBurn * dt);
    }
    ship.vx += ax * dt;
    ship.vy += ay * dt;
    const drag = Math.max(0, 1 - SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    ship.x = Math.max(20, Math.min(WORLD.width - 20, ship.x));
    ship.y = Math.max(20, Math.min(WORLD.height - 20, ship.y));
    if (ship.x <= 20 || ship.x >= WORLD.width - 20) ship.vx *= -0.4;
    if (ship.y <= 20 || ship.y >= WORLD.height - 20) ship.vy *= -0.4;

    // Exhaust trail, kept short.
    if (thrusting && s.trail.length < 60) {
      s.trail.push({ x: ship.x, y: ship.y, life: 0.5 });
    }
    for (const t of s.trail) t.life -= dt;
    s.trail = s.trail.filter((t) => t.life > 0);

    // Asteroids drift; a hard hit costs hull and knocks the ship.
    for (const rock of s.asteroids) {
      rock.x += rock.vx * dt;
      rock.y += rock.vy * dt;
      rock.angle += rock.spin * dt;
      if (rock.x < 10 || rock.x > WORLD.width - 10) rock.vx *= -1;
      if (rock.y < 10 || rock.y > WORLD.height - 10) rock.vy *= -1;
      const d = distance(ship.x, ship.y, rock.x, rock.y);
      if (d < rock.radius + SHIP.radius - 2 && s.hitCooldown <= 0) {
        const impact = Math.hypot(ship.vx - rock.vx, ship.vy - rock.vy);
        const damage = Math.min(12, Math.max(3, Math.round(impact * 0.045)));
        s.hull = Math.max(0, s.hull - damage);
        s.hitFlash = 0.35;
        s.hitCooldown = 1.2;
        const push = 160 / Math.max(1, d);
        ship.vx += (ship.x - rock.x) * push;
        ship.vy += (ship.y - rock.y) * push;
        events |= EVENT_HIT;
        this.logLine(`Hull hit! Asteroid strike, -${damage} hull.`);
        if (s.hull <= 0) return this.endSurvey(false, 'Hull destroyed in the asteroid field.', events);
      }
    }

    // Fuel pods: drift close and the pod is yours.
    for (const pod of s.pods) {
      pod.pulse += dt;
      if (!pod.taken && distance(ship.x, ship.y, pod.x, pod.y) < SHIP.radius + 22) {
        pod.taken = true;
        s.fuel = Math.min(SHIP.fuelMax, s.fuel + MISSION.podFuel);
        events |= EVENT_POD;
        this.logLine(`Fuel pod recovered: +${MISSION.podFuel} fuel.`);
        this.setBanner(`FUEL POD +${MISSION.podFuel}`);
      }
    }

    // Meridian Station refuels a docked ship.
    if (this.dockedAtStation() && s.fuel < SHIP.fuelMax) {
      s.fuel = Math.min(SHIP.fuelMax, s.fuel + MISSION.refuelRate * dt);
      events |= EVENT_REFUEL;
    }

    // Scanning: hold near a world to learn what it holds.
    const { planet, gap } = this.nearestPlanet();
    if (planet && gap < SHIP.scanRange) {
      if (!planet.discovered) {
        s.scanningId = planet.id;
        s.scanProgress += dt / 1.4;
        if (s.scanProgress >= 1) {
          planet.discovered = true;
          planet.scanned = true;
          s.discovered += 1;
          s.scanProgress = 0;
          s.scanningId = null;
          events |= EVENT_DISCOVERED;
          this.logLine(`Found ${planet.name} — ${planet.resource} here (~${planet.stock}${planet.unit}).`);
          this.setBanner(`DISCOVERED ${planet.name.toUpperCase()}`);
        }
      }
    } else {
      s.scanningId = null;
      s.scanProgress = 0;
    }

    // Harvest: inside the ring of a discovered world, ore becomes credits.
    if (planet && planet.discovered && gap < SHIP.harvestRange && planet.stockLeft > 0) {
      const take = Math.min(planet.yieldPerSecond * dt, planet.stockLeft);
      planet.stockLeft -= take;
      planet.harvested += take;
      const earned = take * PRICES[planet.resource];
      s.credits += earned;
      s.harvestedTotal += take;
      events |= EVENT_HARVESTED;
      if (planet.stockLeft <= 0) {
        this.logLine(`${planet.name} tapped out — ${Math.round(planet.harvested)}${planet.unit} lifted.`);
        this.setBanner(`${planet.name.toUpperCase()} DEPLETED`);
      }
    }

    // Score: credits plus a bonus per discovered world.
    s.score = Math.round(s.credits + s.discovered * 40 + s.harvestedTotal * 0.2);

    // Out of fuel far from help: drift to a stop and the survey ends.
    if (s.fuel <= 0 && !this.dockedAtStation() && speed < 6) {
      return this.endSurvey(false, 'Out of fuel, adrift between the stars.', events);
    }

    if (s.credits >= MISSION.quotaCredits) {
      events |= EVENT_QUOTA;
      return this.endSurvey(true, `Quota met — ${Math.round(s.credits)} cr banked.`, events);
    }
    if (s.timeLeft <= 0) {
      const won = s.credits >= MISSION.quotaCredits * 0.6;
      return this.endSurvey(won, won
        ? 'Clock out — a solid haul for the Company.'
        : 'Clock out — the survey window closed.', events);
    }
    return events;
  }

  endSurvey(won, reason, events) {
    const s = this.state;
    s.over = true;
    s.won = won;
    s.overReason = reason;
    s.screen = 'over';
    s.best = Math.max(s.best, s.score);
    this.logLine(won ? `SURVEY COMPLETE — ${reason}` : `SURVEY ENDED — ${reason}`);
    this.logLine(`Final: ${Math.round(s.credits)} cr · ${s.discovered}/7 worlds · ${Math.round(s.harvestedTotal)} units.`);
    return events | EVENT_OVER;
  }
}
