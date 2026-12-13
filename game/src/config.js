// Core constants, layout geometry, upgrade tiers, and deterministic PRNG for Lantern Tide.

export const VIRTUAL_WIDTH = 1280;
export const VIRTUAL_HEIGHT = 720;

export const PIER_EDGE_X = 270;
export const PIER_DECK_Y = 336;
export const WATER_Y = 395;
export const ANGLER_X = 186;
export const ANGLER_Y = 336;
export const LANTERN_POST_X = 244;
export const LANTERN_POS_X = 259;
export const LANTERN_POS_Y = 250;

export const CAST_MIN_DIST = 120;
export const CAST_MAX_DIST = 520;
export const CHARGE_OSC_SPEED = 88; // charge units per second

export const DAY_DURATION_SEC = 240; // ~4 minutes from sunset to deep night
export const NIGHTFALL_PROGRESS = 0.55; // after 55% of day cycle, true night begins

export const BITE_MIN_WAIT_SEC = 1.2;
export const BITE_MAX_WAIT_SEC = 4.5;
export const HOOK_WINDOW_NORMAL_SEC = 0.65;
export const HOOK_WINDOW_RARE_SEC = 0.45;

export const TENSION_MAX = 100;
export const TENSION_SAFE_MIN = 15;
export const TENSION_SAFE_MAX = 85;
export const TENSION_BURST_HOLD_RATE = 38; // +38/s when reeling during struggle
export const TENSION_BURST_RELEASE_RATE = -30; // -30/s when releasing during struggle
export const TENSION_CALM_RELEASE_RATE = -24; // gentle drop when resting between bursts
export const BURST_INTERVAL_MIN_SEC = 0.8;
export const BURST_INTERVAL_MAX_SEC = 1.6;
export const BURST_DURATION_SEC = 0.5;
export const BASE_REEL_POWER = 10.5;

export const DEPTH_ZONES = [
  {
    id: 'shallow',
    label: 'SHALLOW',
    minDist: 120,
    maxDist: 250,
    seabedY: 540,
    depthLabel: '1–3m',
    tint: 'rgba(66, 152, 168, 0.24)',
    accent: '#63d2d6',
  },
  {
    id: 'mid',
    label: 'MID',
    minDist: 250,
    maxDist: 390,
    seabedY: 615,
    depthLabel: '4–8m',
    tint: 'rgba(38, 102, 146, 0.26)',
    accent: '#6ca8f5',
  },
  {
    id: 'deep',
    label: 'DEEP',
    minDist: 390,
    maxDist: 520,
    seabedY: 684,
    depthLabel: '9–15m',
    tint: 'rgba(18, 46, 98, 0.30)',
    accent: '#a78bfa',
  },
];

export const UPGRADE_DEFS = {
  rod: {
    key: 'rod',
    name: 'Bamboo Rod',
    hotkey: '1',
    maxLevel: 4,
    costs: [0, 80, 180, 340],
    titles: ['Reed Pole', 'Ashwood Rod', 'Split-Cane Rod', 'Master Tide Rod'],
    bonuses: [1.0, 1.2, 1.42, 1.68], // reel progress multiplier
    describe: (lvl) => `Reel power ${Math.round(UPGRADE_DEFS.rod.bonuses[lvl - 1] * 100)}%`,
  },
  line: {
    key: 'line',
    name: 'Braided Line',
    hotkey: '2',
    maxLevel: 4,
    costs: [0, 75, 170, 320],
    titles: ['Hemp Twine', 'Waxed Silk', 'Tide Braided', 'Abyssal Cord'],
    calmHoldRates: [16.5, 13.5, 11.0, 8.8], // tension gain/s while holding in calm phase
    describe: (lvl) => `Calm drag +${UPGRADE_DEFS.line.calmHoldRates[lvl - 1].toFixed(1)}/s`,
  },
  bait: {
    key: 'bait',
    name: 'Harbor Bait',
    hotkey: '3',
    maxLevel: 4,
    costs: [0, 65, 150, 290],
    titles: ['Crumb Jig', 'Salted Shrimp', 'Glow Squid', 'Royal Lure'],
    waitScales: [1.0, 0.82, 0.66, 0.52], // scales 1.2-4.5s wait while remaining > 0
    describe: (lvl) => `Bite delay ${Math.round(UPGRADE_DEFS.bait.waitScales[lvl - 1] * 100)}%`,
  },
  lantern: {
    key: 'lantern',
    name: 'Pier Lantern',
    hotkey: '4',
    maxLevel: 4,
    costs: [0, 90, 200, 380],
    titles: ['Tallow Wick', 'Brass Storm', 'Beacon Oil', 'Prism Star'],
    rangesPx: [270, 415, 505, 560], // light reach from pier edge (120..520px cast range)
    describe: (lvl) => `Light reach ${UPGRADE_DEFS.lantern.rangesPx[lvl - 1]}px`,
  },
};

export const FONT_UI = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
export const FONT_MONO = '"Consolas", "Menlo", monospace';

export const PALETTE = {
  woodDark: '#261710',
  woodMid: '#3f2618',
  woodLight: '#5c3823',
  brass: '#e6b85c',
  brassSoft: '#b88b3d',
  cream: '#fbf1dc',
  mutedText: '#d4be98',
  lanternWarm: '#ffcf70',
  lanternGlow: '#ff9c3b',
  safeGreen: '#4cd97b',
  warnYellow: '#f7c948',
  dangerRed: '#f25c54',
  newBadge: '#ff6f59',
  rareGold: '#ffd166',
};

/**
 * Deterministic Mulberry32 PRNG. Never calls the unseeded global RNG.
 */
export function createSeededRng(seedInput) {
  let state = (Number(seedInput) >>> 0) || 1;
  return function nextRandom() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

export function lerp(a, b, t) {
  return a + (b - a) * clamp(t, 0, 1);
}
