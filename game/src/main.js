// Main game controller, deterministic simulation loop, state machine, and ?shot= preview presets for Lantern Tide.

import { SoundEngine } from './audio.js';
import {
  beginCharge,
  chargeToDistance,
  createCastState,
  distanceToLandingX,
  getDepthZoneForDistance,
  launchCast,
  stepCharge,
  updateCastTarget,
} from './cast.js';
import {
  DAY_DURATION_SEC,
  NIGHTFALL_PROGRESS,
  UPGRADE_DEFS,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  WATER_Y,
  clamp,
  createSeededRng,
} from './config.js';
import { computeFishPrice, computeFishStamina, getFishById } from './fish-data.js';
import { renderHud } from './hud.js';
import { attachInput } from './input.js';
import { createReelState, startReelFight, stepReelFight } from './reel.js';
import { createAmbientProps, renderWorld, stepAmbientProps } from './render.js';
import { renderShopOverlay } from './shop.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

function parseQueryParams() {
  const params = new URLSearchParams(window.location.search);
  const rawSeed = Number(params.get('seed'));
  const seed = Number.isFinite(rawSeed) && rawSeed > 0 ? Math.floor(rawSeed) : 1;
  const shot = params.get('shot') || '';
  return { seed, shot };
}

function createCatchRecord(speciesId, sizeCm, isNew) {
  const species = getFishById(speciesId);
  const { sizeFactor, price } = computeFishPrice(species, sizeCm);
  return {
    species,
    speciesId: species.id,
    name: species.name,
    rarity: species.rarity,
    isRare: species.rarity === 'rare',
    zone: species.zone,
    sizeCm,
    sizeFactor,
    price,
    stamina: computeFishStamina(species, sizeCm),
    isNew,
  };
}

function createInitialState(seed) {
  return {
    seed,
    rng: createSeededRng(seed),
    mode: 'idle', // idle | charge | cast | wait | bite | reel | catch_banner | rare_card | shop
    dayNumber: 1,
    dayTime: 0,
    dayProgress: 0,
    paused: false,
    muted: false,
    isHoldingInput: false,
    coins: 0,
    dayWorth: 0,
    dayCatchCount: 0,
    dayCatches: [],
    recentLog: [],
    discovered: new Set(),
    records: {},
    upgrades: { rod: 1, line: 1, bait: 1, lantern: 1 },
    cast: createCastState(),
    reel: createReelState(),
    lastCatch: null,
    toastText: '',
    toastTone: 'info',
    toastTimer: 0,
    elapsed: 0,
    shotPreset: '',
  };
}

function applyCatchToState(state, encounter) {
  const sp = encounter.species;
  const isNew = !state.discovered.has(sp.id);
  state.discovered.add(sp.id);
  const prevBest = state.records[sp.id] ?? 0;
  const recordCm = Math.max(prevBest, encounter.sizeCm);
  state.records[sp.id] = recordCm;

  const entry = {
    species: sp,
    speciesId: sp.id,
    name: sp.name,
    rarity: sp.rarity,
    isRare: sp.rarity === 'rare',
    zone: sp.zone,
    sizeCm: encounter.sizeCm,
    sizeFactor: encounter.sizeFactor,
    price: encounter.price,
    recordCm,
    isNew,
  };

  state.dayCatchCount += 1;
  state.dayWorth += entry.price;
  state.coins += entry.price;
  state.dayCatches.push(entry);
  state.recentLog.unshift(entry);
  if (state.recentLog.length > 5) state.recentLog.length = 5;
  state.lastCatch = entry;
  return entry;
}

function configureShotPreset(state, props, shot) {
  if (!shot) return;
  state.shotPreset = shot;

  const seedCatches = (items) => {
    for (const [id, cm] of items) {
      const sp = getFishById(id);
      const { sizeFactor, price } = computeFishPrice(sp, cm);
      applyCatchToState(state, {
        species: sp,
        sizeCm: cm,
        sizeFactor,
        price,
        stamina: computeFishStamina(sp, cm),
      });
    }
  };

  if (shot === 'reel') {
    state.upgrades = { rod: 2, line: 1, bait: 1, lantern: 1 };
    state.dayTime = 108;
    state.dayProgress = state.dayTime / DAY_DURATION_SEC;
    seedCatches([
      ['harbor_anchovy', 17.5],
      ['copper_bream', 26.0],
      ['harbor_anchovy', 21.8],
      ['twilight_mackerel', 42.6],
      ['gilt_snapper', 36.2],
    ]);
    // Set up active tug-of-war in MID water with Tension Gauge in yellow zone (~66)
    const hookedSp = getFishById('spotted_trout');
    const hookedSize = 54.0;
    const { sizeFactor, price } = computeFishPrice(hookedSp, hookedSize);
    const enc = {
      species: hookedSp,
      sizeCm: hookedSize,
      sizeFactor,
      price,
      stamina: computeFishStamina(hookedSp, hookedSize),
    };
    state.cast.castDist = 338;
    state.cast.bobberX = distanceToLandingX(338);
    state.cast.zone = getDepthZoneForDistance(338);
    startReelFight(state.reel, enc, state.rng);
    state.reel.tension = 68;
    state.reel.progress = 0.62;
    state.reel.isStruggling = true;
    state.reel.burstRemaining = 0.32;
    state.reel.fishDepthOffset = 34;
    state.reel.fishSwimPhase = 1.6;
    state.mode = 'reel';
    state.elapsed = 14.2;
  } else if (shot === 'cast') {
    state.upgrades = { rod: 1, line: 1, bait: 1, lantern: 1 };
    state.dayTime = 78;
    state.dayProgress = state.dayTime / DAY_DURATION_SEC;
    seedCatches([
      ['harbor_anchovy', 17.0],
      ['copper_bream', 25.4],
    ]);
    state.mode = 'charge';
    state.cast.charge = 72;
    updateCastTarget(state.cast, 72);
    state.elapsed = 9.5;
  } else if (shot === 'rare') {
    state.upgrades = { rod: 2, line: 2, bait: 2, lantern: 2 };
    state.dayTime = 186;
    state.dayProgress = state.dayTime / DAY_DURATION_SEC;
    seedCatches([
      ['harbor_anchovy', 18.2],
      ['copper_bream', 29.4],
      ['pier_sculpin', 31.8],
      ['twilight_mackerel', 44.0],
      ['twilight_mackerel', 49.2],
      ['spotted_trout', 56.5],
      ['slate_cod', 68.0],
    ]);
    // Ensure Moonfin Ribbonfish triggers as a brand-new rare unlock!
    const rareSp = getFishById('moonfin_oar');
    const rareSize = 114.6;
    const { sizeFactor, price } = computeFishPrice(rareSp, rareSize);
    const rareCatch = applyCatchToState(state, {
      species: rareSp,
      sizeCm: rareSize,
      sizeFactor,
      price,
      stamina: computeFishStamina(rareSp, rareSize),
    });
    state.lastCatch = rareCatch;
    state.mode = 'rare_card';
    state.elapsed = 22.0;
  } else if (shot === 'shop') {
    state.upgrades = { rod: 2, line: 1, bait: 1, lantern: 2 };
    state.dayTime = DAY_DURATION_SEC;
    state.dayProgress = 1.0;
    seedCatches([
      ['harbor_anchovy', 18.2],
      ['copper_bream', 27.6],
      ['pier_sculpin', 32.0],
      ['twilight_mackerel', 45.2],
      ['spotted_trout', 55.4],
      ['lantern_koi', 58.0],
      ['moonfin_oar', 110.0],
    ]);
    // Subtract simulated prior day spend so coins display realistic mid-progression balance
    state.coins = Math.max(210, state.dayWorth - 170);
    state.mode = 'shop';
    state.elapsed = 30.0;
  }

  // Advance ambient props deterministically so water ripples/gulls/moths settle nicely
  for (let i = 0; i < 40; i++) {
    stepAmbientProps(props, 0.05, state.elapsed + i * 0.05);
  }
}

function announce(text) {
  if (statusEl) statusEl.textContent = text;
}

function setToast(state, text, tone = 'info', duration = 2.0) {
  state.toastText = text;
  state.toastTone = tone;
  state.toastTimer = duration;
  announce(text);
}

const { seed, shot } = parseQueryParams();
const audio = new SoundEngine();
const state = createInitialState(seed);
const ambientProps = createAmbientProps(seed);
configureShotPreset(state, ambientProps, shot);

function resetRun() {
  const wasMuted = state.muted;
  const fresh = createInitialState(state.seed);
  Object.assign(state, fresh);
  state.muted = wasMuted;
  announce('Game restarted. Evening 1 begins.');
}

function startNextEvening() {
  state.dayNumber += 1;
  state.dayTime = 0;
  state.dayProgress = 0;
  state.dayWorth = 0;
  state.dayCatchCount = 0;
  state.dayCatches = [];
  state.cast = createCastState();
  state.reel = createReelState();
  state.mode = 'idle';
  setToast(state, `EVENING ${state.dayNumber} BEGINS`, 'info', 2.0);
}

function enterShop() {
  state.paused = false;
  state.isHoldingInput = false;
  state.mode = 'shop';
  announce(`Evening ${state.dayNumber} summary. Day worth ${state.dayWorth} gold.`);
}

function buyUpgrade(key) {
  if (state.mode !== 'shop') return false;
  const def = UPGRADE_DEFS[key];
  if (!def) return false;
  const currentLvl = state.upgrades[key];
  if (currentLvl >= def.maxLevel) {
    setToast(state, `${def.name.toUpperCase()} ALREADY MAX LEVEL`, 'info', 1.5);
    return false;
  }
  const cost = def.costs[currentLvl];
  if (state.coins < cost) {
    setToast(state, `NEED ${cost}g FOR ${def.name.toUpperCase()}`, 'danger', 1.6);
    return false;
  }
  state.coins -= cost;
  state.upgrades[key] = currentLvl + 1;
  audio.playUpgrade();
  setToast(state, `UPGRADED ${def.name.toUpperCase()} TO LV ${state.upgrades[key]}!`, 'info', 1.8);
  return true;
}

function dismissCatchCard() {
  if (state.mode === 'rare_card' || state.mode === 'catch_banner') {
    state.mode = 'idle';
    if (state.dayTime >= DAY_DURATION_SEC) {
      enterShop();
    }
  }
}

const input = attachInput(canvas, {
  getMode: () => state.mode,
  onFirstGesture: () => audio.unlock(),
  onHoldChange: (held) => {
    state.isHoldingInput = held;
  },
  onPrimaryDown: () => {
    if (state.paused) return;
    if (state.mode === 'rare_card' || state.mode === 'catch_banner') {
      dismissCatchCard();
      return;
    }
    if (state.mode === 'idle') {
      beginCharge(state.cast);
      state.mode = 'charge';
      return;
    }
    if (state.mode === 'bite') {
      // Successful hook inside reaction window!
      const enc = state.cast.pendingEncounter;
      startReelFight(state.reel, enc, state.rng);
      state.mode = 'reel';
      audio.playSplash(0.95);
      announce(`Hooked ${enc.species.name}! Manage tension in the 15-85 safe zone.`);
    }
  },
  onPrimaryUp: () => {
    if (state.paused) return;
    if (state.mode === 'charge') {
      const lanternRangePx = UPGRADE_DEFS.lantern.rangesPx[state.upgrades.lantern - 1];
      const isDark = state.dayProgress >= NIGHTFALL_PROGRESS;
      launchCast(state.cast, state.rng, {
        baitLevel: state.upgrades.bait,
        lanternRangePx,
        isDark,
      });
      state.mode = 'cast';
      audio.playCast();
      announce(`Cast ${Math.round(state.cast.castDist)}px into ${state.cast.zone.label} water.`);
    }
  },
  onConfirmKey: () => {
    if (state.mode === 'rare_card' || state.mode === 'catch_banner') {
      dismissCatchCard();
    } else if (state.mode === 'shop') {
      startNextEvening();
    }
  },
  onButtonClick: (id) => {
    if (id === 'pause') {
      if (state.mode === 'shop') return;
      state.paused = !state.paused;
      announce(state.paused ? 'Game paused.' : 'Game resumed.');
    } else if (id === 'mute') {
      state.muted = audio.toggleMute();
      announce(state.muted ? 'Audio muted.' : 'Audio unmuted.');
    } else if (id === 'restart') {
      resetRun();
    } else if (id === 'packUp') {
      if (state.mode === 'shop') {
        startNextEvening();
      } else {
        enterShop();
      }
    } else if (id === 'cardContinue') {
      dismissCatchCard();
    } else if (id === 'nextDay') {
      startNextEvening();
    } else if (id === 'freshRun') {
      resetRun();
    } else if (id.startsWith('buy_')) {
      buyUpgrade(id.slice(4));
    }
  },
});

function stepSimulation(dt) {
  if (state.toastTimer > 0) {
    state.toastTimer = Math.max(0, state.toastTimer - dt);
  }
  if (state.paused) return;

  state.elapsed += dt;
  stepAmbientProps(ambientProps, dt, state.elapsed);

  // Advance day clock (~4 minutes) while fishing
  if (state.mode !== 'shop' && state.mode !== 'rare_card' && state.mode !== 'catch_banner') {
    const prevDark = state.dayProgress >= NIGHTFALL_PROGRESS;
    state.dayTime = Math.min(DAY_DURATION_SEC, state.dayTime + dt);
    state.dayProgress = state.dayTime / DAY_DURATION_SEC;
    if (!prevDark && state.dayProgress >= NIGHTFALL_PROGRESS) {
      setToast(state, 'NIGHTFALL! RARE FISH STIR IN THE LANTERN LIGHT', 'info', 2.8);
    }
    if (state.dayTime >= DAY_DURATION_SEC && state.mode === 'idle') {
      enterShop();
      return;
    }
  }

  if (state.mode === 'charge') {
    stepCharge(state.cast, dt);
  } else if (state.mode === 'cast') {
    state.cast.flightProgress += dt / state.cast.flightDuration;
    if (state.cast.flightProgress >= 1) {
      state.cast.flightProgress = 1;
      state.cast.bobberX = state.cast.targetX;
      state.cast.bobberY = WATER_Y;
      state.mode = 'wait';
      audio.playSplash(0.8);
    }
  } else if (state.mode === 'wait') {
    state.cast.waitTimer -= dt;
    if (state.cast.waitTimer <= 0) {
      state.mode = 'bite';
      audio.playBite();
      announce('Bite! Press Space or click now!');
    }
  } else if (state.mode === 'bite') {
    state.cast.hookTimer -= dt;
    if (state.cast.hookTimer <= 0) {
      state.mode = 'idle';
      setToast(state, 'TOO SLOW! THE FISH SLIPPED AWAY', 'danger', 1.8);
    }
  } else if (state.mode === 'reel') {
    stepReelFight(state.reel, dt, state.isHoldingInput, state.rng, {
      rodLevel: state.upgrades.rod,
      lineLevel: state.upgrades.line,
    });
    if (state.isHoldingInput && !state.reel.snapped) {
      audio.playReelTick(state.reel.tension);
    }
    if (state.reel.snapped) {
      audio.playSnap();
      state.mode = 'idle';
      setToast(state, 'LINE SNAPPED! EASE OFF DURING SURGES', 'danger', 2.2);
    } else if (state.reel.landed) {
      const caught = applyCatchToState(state, state.reel.encounter);
      audio.playCatch(caught.isRare);
      state.mode = caught.isRare || caught.isNew ? 'rare_card' : 'catch_banner';
      announce(`Landed ${caught.name}, ${caught.sizeCm.toFixed(1)}cm, worth ${caught.price} gold.`);
    }
  }
}

function renderFrame() {
  ctx.clearRect(0, 0, VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  renderWorld(ctx, ambientProps, state, state.elapsed);
  renderHud(ctx, state, input.getHoverId());
  renderShopOverlay(ctx, state, input.getHoverId());
}

// Expose deterministic inspection API for automated verification (never alters gameplay without explicit test calls)
window.__LANTERN_TIDE__ = {
  getState: () => ({
    mode: state.mode,
    paused: state.paused,
    muted: state.muted,
    dayNumber: state.dayNumber,
    dayTime: state.dayTime,
    dayProgress: state.dayProgress,
    dayCatchCount: state.dayCatchCount,
    dayWorth: state.dayWorth,
    coins: state.coins,
    discoveredCount: state.discovered.size,
    discovered: [...state.discovered],
    upgrades: { ...state.upgrades },
    cast: {
      charge: state.cast.charge,
      castDist: state.cast.castDist,
      zoneId: state.cast.zone?.id,
      waitTimer: state.cast.waitTimer,
      hookDuration: state.cast.hookDuration,
      hookTimer: state.cast.hookTimer,
    },
    reel: {
      tension: state.reel.tension,
      progress: state.reel.progress,
      isStruggling: state.reel.isStruggling,
      snapped: state.reel.snapped,
      landed: state.reel.landed,
    },
    recentLog: state.recentLog.map((e) => ({ ...e, species: undefined })),
    dayCatches: state.dayCatches.map((e) => ({ ...e, species: undefined })),
  }),
  stepSimulation,
  renderFrame,
  chargeToDistance,
  buyUpgrade,
  enterShop,
  startNextEvening,
  resetRun,
};

let lastFrameMs = 0;
function loop(nowMs) {
  if (!lastFrameMs) lastFrameMs = nowMs;
  const rawDt = (nowMs - lastFrameMs) / 1000;
  lastFrameMs = nowMs;
  const dt = clamp(rawDt, 0, 0.05);

  if (!state.shotPreset) {
    stepSimulation(dt);
  }
  renderFrame();
  window.requestAnimationFrame(loop);
}

renderFrame();
if (!state.shotPreset) {
  window.requestAnimationFrame(loop);
}
