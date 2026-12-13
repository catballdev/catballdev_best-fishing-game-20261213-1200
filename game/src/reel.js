// Tension-based reeling tug-of-war mechanics.
// Struggle bursts occur every 0.8-1.6s lasting 0.5s.
// Holding during struggle: +38/s tension; releasing: -30/s tension; >= 100 snaps line.
// Reel progress accumulates ONLY while tension sits inside the 15-85 safe zone.

import {
  BASE_REEL_POWER,
  BURST_DURATION_SEC,
  BURST_INTERVAL_MAX_SEC,
  BURST_INTERVAL_MIN_SEC,
  TENSION_BURST_HOLD_RATE,
  TENSION_BURST_RELEASE_RATE,
  TENSION_CALM_RELEASE_RATE,
  TENSION_MAX,
  TENSION_SAFE_MAX,
  TENSION_SAFE_MIN,
  UPGRADE_DEFS,
  clamp,
} from './config.js';

export function createReelState() {
  return {
    encounter: null,
    tension: 42,
    progress: 0,
    isStruggling: false,
    burstCooldown: 1.0,
    burstRemaining: 0,
    fishDepthOffset: 48,
    fishSwimPhase: 0,
    snapped: false,
    landed: false,
  };
}

function nextBurstDelay(rng, struggleStrength) {
  const base = BURST_INTERVAL_MIN_SEC + rng() * (BURST_INTERVAL_MAX_SEC - BURST_INTERVAL_MIN_SEC);
  // Stronger species surge near the brisker end while staying strictly within 0.8-1.6s
  const bias = clamp((struggleStrength - 0.7) * 0.16, 0, 0.25);
  return clamp(base - bias, BURST_INTERVAL_MIN_SEC, BURST_INTERVAL_MAX_SEC);
}

export function startReelFight(reel, encounter, rng) {
  reel.encounter = encounter;
  reel.tension = 40;
  reel.progress = 0;
  reel.isStruggling = false;
  reel.burstRemaining = 0;
  reel.burstCooldown = nextBurstDelay(rng, encounter.species.struggle);
  reel.fishDepthOffset = 52;
  reel.fishSwimPhase = 0;
  reel.snapped = false;
  reel.landed = false;
}

export function stepReelFight(reel, dt, isHoldingReel, rng, { rodLevel, lineLevel }) {
  if (!reel.encounter || reel.snapped || reel.landed) return;

  const species = reel.encounter.species;
  const rodMult = UPGRADE_DEFS.rod.bonuses[clamp(rodLevel, 1, 4) - 1] ?? 1.0;
  const calmHoldRate = UPGRADE_DEFS.line.calmHoldRates[clamp(lineLevel, 1, 4) - 1] ?? 16.5;

  const activeStruggle = reel.isStruggling;

  // Apply tension physics: exact +38/s hold & -30/s release during bursts
  let deltaTension = 0;
  if (activeStruggle) {
    deltaTension = isHoldingReel ? TENSION_BURST_HOLD_RATE : TENSION_BURST_RELEASE_RATE;
  } else {
    deltaTension = isHoldingReel ? calmHoldRate : TENSION_CALM_RELEASE_RATE;
  }

  // Update burst timer after evaluating this frame's active struggle phase
  if (reel.isStruggling) {
    reel.burstRemaining -= dt;
    if (reel.burstRemaining <= 0) {
      reel.isStruggling = false;
      reel.burstRemaining = 0;
      reel.burstCooldown = nextBurstDelay(rng, species.struggle);
    }
  } else {
    reel.burstCooldown -= dt;
    if (reel.burstCooldown <= 0) {
      reel.isStruggling = true;
      reel.burstRemaining = BURST_DURATION_SEC;
    }
  }

  reel.tension = clamp(reel.tension + deltaTension * dt, 0, TENSION_MAX);

  if (reel.tension >= TENSION_MAX) {
    reel.snapped = true;
    return;
  }

  // Progress accumulates ONLY when tension is in the 15-85 safe zone (frozen outside)
  const inSafeZone = reel.tension >= TENSION_SAFE_MIN && reel.tension <= TENSION_SAFE_MAX;
  if (inSafeZone && isHoldingReel) {
    const stamina = Math.max(1, reel.encounter.stamina);
    const gain = ((BASE_REEL_POWER * rodMult) / stamina) * dt;
    reel.progress = clamp(reel.progress + gain, 0, 1);
  }

  reel.fishSwimPhase += dt * (reel.isStruggling ? 14 : 5);
  reel.fishDepthOffset = 58 * (1 - reel.progress * 0.72) + (reel.isStruggling ? Math.sin(reel.fishSwimPhase) * 9 : 0);

  if (reel.progress >= 1) {
    reel.progress = 1;
    reel.landed = true;
  }
}
