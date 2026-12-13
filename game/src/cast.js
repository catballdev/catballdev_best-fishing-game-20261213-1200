// Casting physics, linear distance mapping (120-520px), depth band resolution,
// bite wait timer (1.2-4.5s scaled by bait), and reaction hook window (0.65s normal / 0.45s rare).

import {
  BITE_MAX_WAIT_SEC,
  BITE_MIN_WAIT_SEC,
  CAST_MAX_DIST,
  CAST_MIN_DIST,
  CHARGE_OSC_SPEED,
  DEPTH_ZONES,
  HOOK_WINDOW_NORMAL_SEC,
  HOOK_WINDOW_RARE_SEC,
  PIER_EDGE_X,
  UPGRADE_DEFS,
  WATER_Y,
  clamp,
} from './config.js';
import { rollFishEncounter } from './fish-data.js';

export function chargeToDistance(charge) {
  const normalized = clamp(charge, 0, 100) / 100;
  return CAST_MIN_DIST + normalized * (CAST_MAX_DIST - CAST_MIN_DIST);
}

export function distanceToLandingX(distPx) {
  return PIER_EDGE_X + clamp(distPx, CAST_MIN_DIST, CAST_MAX_DIST);
}

export function getDepthZoneForDistance(distPx) {
  if (distPx < DEPTH_ZONES[1].minDist) return DEPTH_ZONES[0];
  if (distPx < DEPTH_ZONES[2].minDist) return DEPTH_ZONES[1];
  return DEPTH_ZONES[2];
}

export function computeBiteWaitSeconds(rng, baitLevel) {
  const scale = UPGRADE_DEFS.bait.waitScales[clamp(baitLevel, 1, 4) - 1] ?? 1.0;
  const baseWait = BITE_MIN_WAIT_SEC + rng() * (BITE_MAX_WAIT_SEC - BITE_MIN_WAIT_SEC);
  return Math.max(0.45, Number((baseWait * scale).toFixed(3)));
}

export function createCastState() {
  return {
    charge: 0,
    chargeDir: 1,
    castDist: CAST_MIN_DIST,
    targetX: distanceToLandingX(CAST_MIN_DIST),
    zone: DEPTH_ZONES[0],
    inLanternLight: true,
    flightProgress: 0,
    flightDuration: 0.48,
    bobberX: distanceToLandingX(CAST_MIN_DIST),
    bobberY: WATER_Y,
    waitTimer: 0,
    hookTimer: 0,
    hookDuration: HOOK_WINDOW_NORMAL_SEC,
    pendingEncounter: null,
  };
}

export function beginCharge(cast) {
  cast.charge = 0;
  cast.chargeDir = 1;
  updateCastTarget(cast, cast.charge);
}

export function stepCharge(cast, dt) {
  cast.charge += cast.chargeDir * CHARGE_OSC_SPEED * dt;
  if (cast.charge >= 100) {
    cast.charge = 100;
    cast.chargeDir = -1;
  } else if (cast.charge <= 0) {
    cast.charge = 0;
    cast.chargeDir = 1;
  }
  updateCastTarget(cast, cast.charge);
}

export function updateCastTarget(cast, chargeValue) {
  cast.castDist = chargeToDistance(chargeValue);
  cast.targetX = distanceToLandingX(cast.castDist);
  cast.zone = getDepthZoneForDistance(cast.castDist);
}

export function launchCast(cast, rng, { baitLevel, lanternRangePx, isDark }) {
  updateCastTarget(cast, cast.charge);
  cast.inLanternLight = cast.castDist <= lanternRangePx;
  cast.flightProgress = 0;
  cast.flightDuration = 0.36 + (cast.castDist - CAST_MIN_DIST) / 1400;
  cast.waitTimer = computeBiteWaitSeconds(rng, baitLevel);
  cast.pendingEncounter = rollFishEncounter(rng, {
    zoneId: cast.zone.id,
    isDark,
    inLanternLight: cast.inLanternLight,
  });
  const isRare = cast.pendingEncounter.species.rarity === 'rare';
  cast.hookDuration = isRare ? HOOK_WINDOW_RARE_SEC : HOOK_WINDOW_NORMAL_SEC;
  cast.hookTimer = cast.hookDuration;
}

export function getCastArcPoints(startX, startY, endX, endY, steps = 18) {
  const dist = Math.max(40, endX - startX);
  const peakHeight = 58 + dist * 0.22;
  const pts = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = startX + (endX - startX) * t;
    const linearY = startY + (endY - startY) * t;
    const arcLift = Math.sin(t * Math.PI) * peakHeight;
    pts.push({ x, y: linearY - arcLift });
  }
  return pts;
}
