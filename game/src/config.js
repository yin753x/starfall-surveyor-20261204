// Starfall Surveyor — tuning, world layout and the survey catalogue.
// Every number here is a design choice: fuel and time must make a route a
// decision, and the far planets must pay better than the near ones.
export const VIEW = { width: 1280, height: 720 };
export const WORLD = { width: 2600, height: 1800 };
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  thrust: 260, // px/s^2 while a thrust key is held
  boostMultiplier: 1.8,
  drag: 0.35, // per second, gentle drift
  maxSpeed: 340,
  fuelMax: 100,
  fuelBurn: 5.5, // per second of thrust
  boostBurn: 11,
  brakeBurn: 2,
  hullMax: 100,
  scanRange: 190,
  harvestRange: 78,
  harvestRate: 26, // credits per second while docked in the harvest ring
};

export const MISSION = {
  durationSeconds: 300, // 5:00 on the clock
  quotaCredits: 1200, // reach this to complete the survey early
  startFuel: 100,
  startHull: 100,
  refuelRate: 34, // per second while docked at Meridian Station
  podFuel: 30, // fuel gained from a drifting pod
};

export const STATION = {
  name: 'Meridian Station',
  x: 300,
  y: 900,
  radius: 46,
  dockRange: 110,
};

// The survey catalogue: seven places worth reaching. Distance from the
// station, payout and danger all grow together, so the route is a decision.
export const PLANETS = [
  {
    id: 'cinder', name: 'Cinderwick', kind: 'Volcanic world',
    x: 640, y: 520, radius: 52, color: '#e8632c', dark: '#7a2c10',
    resource: 'Ferrite', unit: 't', yieldPerSecond: 16, stock: 320,
    blurb: 'Basalt plains split by rivers of slow lava. Ferrite veins glow in the cracks.',
  },
  {
    id: 'tideglass', name: 'Tideglass', kind: 'Ocean moon',
    x: 1150, y: 330, radius: 44, color: '#3fb7c9', dark: '#155e6b',
    resource: 'Water Ice', unit: 't', yieldPerSecond: 14, stock: 300,
    blurb: 'A frozen sea under a thin sky. Ice cores here are pure enough to drink.',
  },
  {
    id: 'rustmoor', name: 'Rustmoor', kind: 'Desert planet',
    x: 900, y: 1330, radius: 60, color: '#c98a3f', dark: '#6b4420',
    resource: 'Copper Ore', unit: 't', yieldPerSecond: 15, stock: 340,
    blurb: 'Dune seas hide old mining roads. The ore is shallow and easy to lift.',
  },
  {
    id: 'veil', name: 'Veil of Nine', kind: 'Ringed gas giant',
    x: 1780, y: 620, radius: 88, color: '#b78ae0', dark: '#5b3a86',
    resource: 'Helium-3', unit: 'kg', yieldPerSecond: 22, stock: 260,
    blurb: 'Its rings are shepherded ice. Scoop the light gas where the rings thin out.',
  },
  {
    id: 'hollow', name: 'Hollow Star', kind: 'Dead star remnant',
    x: 2150, y: 1290, radius: 40, color: '#e8e4d8', dark: '#8a8578',
    resource: 'Xenocrystals', unit: 'kg', yieldPerSecond: 30, stock: 200,
    blurb: 'A white dwarf that burned out long ago. Crystals grow in its cold shadow.',
  },
  {
    id: 'marrow', name: 'Marrowdeep', kind: 'Ice giant',
    x: 1500, y: 1560, radius: 66, color: '#5a7de0', dark: '#2c3f7a',
    resource: 'Methane Ice', unit: 't', yieldPerSecond: 18, stock: 300,
    blurb: 'Storms the size of continents. The ice below them burns blue and clean.',
  },
  {
    id: 'emberfall', name: 'Emberfall', kind: 'Lava moon',
    x: 2320, y: 380, radius: 48, color: '#f2c14e', dark: '#8a5c10',
    resource: 'Gold Veins', unit: 'kg', yieldPerSecond: 34, stock: 180,
    blurb: 'The farthest rock on the chart, and the richest. Only fast ships come home from it.',
  },
];

export const ASTEROIDS = 26;
export const FUEL_PODS = 5;
export const STAR_COUNT = 260;

export const PRICES = {
  Ferrite: 1, 'Water Ice': 1, 'Copper Ore': 1, 'Methane Ice': 2,
  'Helium-3': 3, Xenocrystals: 4, 'Gold Veins': 5,
};

export const LOG_CAPACITY = 9;
