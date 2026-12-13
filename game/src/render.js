// Procedural 2D Canvas renderer for Lantern Tide:
// Dusk-to-night sky, sunset gradient, distant silhouettes, wooden pier, swaying lantern with warm glow,
// water surface ripples and lantern reflections, seabed depth bands, moths, gulls, animated angler, and 12 distinct fish.

import {
  ANGLER_X,
  ANGLER_Y,
  DEPTH_ZONES,
  FONT_UI,
  LANTERN_POS_X,
  LANTERN_POS_Y,
  LANTERN_POST_X,
  NIGHTFALL_PROGRESS,
  PALETTE,
  PIER_DECK_Y,
  PIER_EDGE_X,
  UPGRADE_DEFS,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  WATER_Y,
  clamp,
  createSeededRng,
  lerp,
} from './config.js';
import { getCastArcPoints } from './cast.js';

function mixHex(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return `rgb(${r},${g},${bl})`;
}

export function drawRoundedRect(ctx, x, y, w, h, r) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

export function drawWoodPanel(ctx, x, y, w, h, options = {}) {
  const radius = options.radius ?? 10;
  const fillTop = options.fillTop ?? '#3c2416';
  const fillBottom = options.fillBottom ?? '#24140d';
  const border = options.border ?? PALETTE.brassSoft;
  const lineWidth = options.lineWidth ?? 2;

  ctx.save();
  if (options.shadow !== false) {
    ctx.shadowColor = 'rgba(0, 0, 0, 0.45)';
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
  }
  drawRoundedRect(ctx, x, y, w, h, radius);
  const grad = ctx.createLinearGradient(x, y, x, y + h);
  grad.addColorStop(0, fillTop);
  grad.addColorStop(1, fillBottom);
  ctx.fillStyle = grad;
  ctx.fill();

  ctx.shadowColor = 'transparent';
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = border;
  ctx.stroke();

  // Subtle top bevel highlight
  drawRoundedRect(ctx, x + 2, y + 2, w - 4, h - 4, Math.max(2, radius - 2));
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(255, 224, 160, 0.12)';
  ctx.stroke();
  ctx.restore();
}

/**
 * Draws text mathematically centered inside an anchor point (cx, cy) using exact glyph bounds.
 */
export function drawCenteredText(ctx, text, cx, cy, font, color, options = {}) {
  ctx.save();
  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  const str = String(text);
  let metrics = ctx.measureText(str);
  if (options.maxWidth && metrics.width > options.maxWidth) {
    const scale = options.maxWidth / metrics.width;
    const match = /(\d+(?:\.\d+)?)px/.exec(font);
    if (match) {
      const nextPx = Math.max(9, Math.floor(parseFloat(match[1]) * scale));
      ctx.font = font.replace(match[0], `${nextPx}px`);
      metrics = ctx.measureText(str);
    }
  }

  const ascent = metrics.actualBoundingBoxAscent || 8;
  const descent = metrics.actualBoundingBoxDescent || 2;
  const drawY = cy + (ascent - descent) / 2;

  if (options.shadowColor) {
    ctx.fillStyle = options.shadowColor;
    ctx.fillText(str, cx, drawY + (options.shadowOffsetY ?? 1.5));
  }
  ctx.fillStyle = color;
  ctx.fillText(str, cx, drawY);
  ctx.restore();
}

export function createAmbientProps(seed = 1) {
  const rng = createSeededRng(seed + 777);
  const stars = [];
  for (let i = 0; i < 64; i++) {
    stars.push({
      x: 40 + rng() * (VIRTUAL_WIDTH - 80),
      y: 22 + rng() * (WATER_Y - 125),
      r: 0.7 + rng() * 1.4,
      phase: rng() * Math.PI * 2,
      speed: 1.1 + rng() * 2.1,
    });
  }

  const moths = [];
  for (let i = 0; i < 10; i++) {
    moths.push({
      orbitR: 12 + rng() * 34,
      orbitY: 8 + rng() * 20,
      angle: rng() * Math.PI * 2,
      speed: (rng() > 0.5 ? 1 : -1) * (1.5 + rng() * 1.8),
      size: 1.5 + rng() * 1.4,
    });
  }

  const gulls = [];
  for (let i = 0; i < 4; i++) {
    gulls.push({
      baseX: 340 + i * 190 + rng() * 80,
      baseY: 112 + (i % 2) * 34 + rng() * 28,
      speed: 12 + rng() * 10,
      wingPhase: rng() * Math.PI * 2,
      scale: 0.75 + rng() * 0.35,
    });
  }

  const ambientFish = [];
  for (let i = 0; i < 14; i++) {
    const zoneIdx = i < 5 ? 0 : i < 10 ? 1 : 2;
    const zone = DEPTH_ZONES[zoneIdx];
    const minX = PIER_EDGE_X + zone.minDist + 12;
    const maxX = PIER_EDGE_X + zone.maxDist - 12;
    ambientFish.push({
      zoneId: zone.id,
      x: minX + rng() * (maxX - minX),
      minX,
      maxX,
      y: WATER_Y + 34 + zoneIdx * 62 + rng() * 44,
      dir: rng() > 0.5 ? 1 : -1,
      speed: 10 + rng() * 14,
      len: 14 + zoneIdx * 9 + rng() * 12,
      phase: rng() * Math.PI * 2,
      rareGlow: zoneIdx === 2 && i >= 12,
    });
  }

  const ripples = [];
  for (let i = 0; i < 18; i++) {
    ripples.push({
      x: 20 + rng() * (VIRTUAL_WIDTH - 40),
      y: WATER_Y + 8 + rng() * 210,
      len: 24 + rng() * 56,
      phase: rng() * Math.PI * 2,
      speed: 0.6 + rng() * 0.8,
    });
  }

  return { stars, moths, gulls, ambientFish, ripples };
}

export function stepAmbientProps(props, dt, elapsed) {
  for (const m of props.moths) {
    m.angle += m.speed * dt;
  }
  for (const g of props.gulls) {
    g.baseX -= g.speed * dt;
    if (g.baseX < -60) g.baseX = VIRTUAL_WIDTH + 60;
    g.wingPhase += dt * 3.8;
  }
  for (const f of props.ambientFish) {
    f.x += f.dir * f.speed * dt;
    f.phase += dt * 4.2;
    if (f.x < f.minX) {
      f.x = f.minX;
      f.dir = 1;
    } else if (f.x > f.maxX) {
      f.x = f.maxX;
      f.dir = -1;
    }
  }
  for (const r of props.ripples) {
    r.phase = elapsed * r.speed + r.x * 0.01;
  }
}

function drawSkyAndMountains(ctx, props, dayProgress, elapsed) {
  const duskToDark = clamp(dayProgress / 0.85, 0, 1);
  const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  skyGrad.addColorStop(0, mixHex('#182854', '#060a1c', duskToDark));
  skyGrad.addColorStop(0.46, mixHex('#4a2f5b', '#0f1838', duskToDark));
  skyGrad.addColorStop(0.78, mixHex('#c95b67', '#1c234a', duskToDark));
  skyGrad.addColorStop(1, mixHex('#f5945c', '#292d57', duskToDark));
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, VIRTUAL_WIDTH, WATER_Y);

  // Orange-pink sunset horizon glow band
  const sunsetAlpha = clamp(1 - dayProgress * 1.18, 0.14, 0.92);
  const sunsetGrad = ctx.createRadialGradient(780, WATER_Y - 12, 20, 780, WATER_Y - 12, 540);
  sunsetGrad.addColorStop(0, `rgba(255, 168, 92, ${sunsetAlpha * 0.72})`);
  sunsetGrad.addColorStop(0.45, `rgba(235, 96, 118, ${sunsetAlpha * 0.42})`);
  sunsetGrad.addColorStop(1, 'rgba(30, 35, 72, 0)');
  ctx.fillStyle = sunsetGrad;
  ctx.fillRect(0, 80, VIRTUAL_WIDTH, WATER_Y - 80);

  // Twinkling stars emerge as twilight deepens
  const starOpacity = clamp((dayProgress - 0.22) / 0.55, 0, 1);
  if (starOpacity > 0.01) {
    ctx.save();
    for (const s of props.stars) {
      const twinkle = 0.45 + 0.55 * Math.sin(elapsed * s.speed + s.phase);
      ctx.fillStyle = `rgba(248, 244, 224, ${starOpacity * twinkle * 0.9})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crescent moon (pure curved crescent path without an opaque cutout circle)
    const moonAlpha = clamp((dayProgress - 0.34) / 0.4, 0, 0.95);
    if (moonAlpha > 0.02) {
      const mx = 740;
      const my = 128 - dayProgress * 26;
      const halo = ctx.createRadialGradient(mx, my, 8, mx, my, 64);
      halo.addColorStop(0, `rgba(255, 240, 198, ${moonAlpha * 0.32})`);
      halo.addColorStop(1, 'rgba(255, 240, 198, 0)');
      ctx.fillStyle = halo;
      ctx.beginPath();
      ctx.arc(mx, my, 64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = `rgba(255, 243, 206, ${moonAlpha})`;
      ctx.beginPath();
      ctx.arc(mx, my, 18, Math.PI * 0.35, Math.PI * 1.65, false);
      ctx.quadraticCurveTo(mx - 10, my, mx + Math.cos(Math.PI * 0.35) * 18, my + Math.sin(Math.PI * 0.35) * 18);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  // Far mountain ridge silhouette
  ctx.fillStyle = mixHex('#2e2544', '#0d1329', duskToDark);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 336);
  ctx.lineTo(130, 304);
  ctx.lineTo(280, 332);
  ctx.lineTo(445, 286);
  ctx.lineTo(615, 330);
  ctx.lineTo(790, 294);
  ctx.lineTo(950, 326);
  ctx.lineTo(1110, 290);
  ctx.lineTo(1280, 318);
  ctx.lineTo(1280, WATER_Y);
  ctx.closePath();
  ctx.fill();

  // Closer ink headland silhouette + tiny distant beacon
  ctx.fillStyle = mixHex('#1a1932', '#070c1c', duskToDark);
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.lineTo(0, 360);
  ctx.lineTo(175, 344);
  ctx.lineTo(360, 366);
  ctx.lineTo(540, 348);
  ctx.lineTo(715, 368);
  ctx.lineTo(910, 345);
  ctx.lineTo(1080, 355);
  ctx.lineTo(1280, 342);
  ctx.lineTo(1280, WATER_Y);
  ctx.closePath();
  ctx.fill();

  // Gliding seagull silhouettes (gradually settle after dark)
  const gullAlpha = clamp(1.0 - (dayProgress - 0.52) * 1.4, 0.2, 0.85);
  ctx.save();
  ctx.strokeStyle = `rgba(18, 20, 42, ${gullAlpha})`;
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const g of props.gulls) {
    const flap = Math.sin(g.wingPhase) * 6 * g.scale;
    const span = 14 * g.scale;
    ctx.beginPath();
    ctx.moveTo(g.baseX - span, g.baseY - flap);
    ctx.quadraticCurveTo(g.baseX - span * 0.45, g.baseY - 6 * g.scale, g.baseX, g.baseY);
    ctx.quadraticCurveTo(g.baseX + span * 0.45, g.baseY - 6 * g.scale, g.baseX + span, g.baseY - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawWaterAndBands(ctx, props, state, elapsed) {
  const { dayProgress, upgrades, cast, mode } = state;
  const lanternLevel = upgrades.lantern;
  const lanternRangePx = UPGRADE_DEFS.lantern.rangesPx[lanternLevel - 1];
  const lanternEdgeX = PIER_EDGE_X + lanternRangePx;
  const duskToDark = clamp(dayProgress / 0.85, 0, 1);

  // Deep ocean gradient
  const waterGrad = ctx.createLinearGradient(0, WATER_Y, 0, VIRTUAL_HEIGHT);
  waterGrad.addColorStop(0, mixHex('#235473', '#0e2845', duskToDark));
  waterGrad.addColorStop(0.32, mixHex('#183e5c', '#0a1e38', duskToDark));
  waterGrad.addColorStop(0.75, mixHex('#0e2540', '#061224', duskToDark));
  waterGrad.addColorStop(1, '#040a16');
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, WATER_Y, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - WATER_Y);

  // Seabed shelf profiles across Shallow / Mid / Deep
  const shallowEnd = PIER_EDGE_X + DEPTH_ZONES[0].maxDist;
  const midEnd = PIER_EDGE_X + DEPTH_ZONES[1].maxDist;
  const deepEnd = PIER_EDGE_X + DEPTH_ZONES[2].maxDist;

  // Highlight active target zone column gently when aiming/waiting/reeling
  const showTargetColumn = mode === 'charge' || mode === 'cast' || mode === 'wait' || mode === 'bite' || mode === 'reel';
  if (showTargetColumn && cast.zone) {
    const zx1 = PIER_EDGE_X + cast.zone.minDist;
    const zx2 = PIER_EDGE_X + cast.zone.maxDist;
    const colGrad = ctx.createLinearGradient(0, WATER_Y, 0, VIRTUAL_HEIGHT);
    colGrad.addColorStop(0, cast.zone.tint);
    colGrad.addColorStop(1, 'rgba(10, 20, 42, 0.04)');
    ctx.fillStyle = colGrad;
    ctx.fillRect(zx1, WATER_Y, zx2 - zx1, VIRTUAL_HEIGHT - WATER_Y);
  }

  // Lantern underwater warm glow cone & reflection column
  const lanternStrength = 0.55 + lanternLevel * 0.11 + (dayProgress >= NIGHTFALL_PROGRESS ? 0.16 : 0);
  const lightWash = ctx.createRadialGradient(
    LANTERN_POS_X + 20,
    WATER_Y + 6,
    18,
    LANTERN_POS_X + 110,
    WATER_Y + 60,
    lanternRangePx + 95,
  );
  lightWash.addColorStop(0, `rgba(255, 206, 112, ${clamp(lanternStrength * 0.36, 0.2, 0.5)})`);
  lightWash.addColorStop(0.55, `rgba(255, 168, 72, ${clamp(lanternStrength * 0.16, 0.08, 0.25)})`);
  lightWash.addColorStop(1, 'rgba(255, 150, 50, 0)');
  ctx.fillStyle = lightWash;
  ctx.fillRect(0, WATER_Y, Math.min(VIRTUAL_WIDTH, lanternEdgeX + 80), 260);

  // Lantern vertical shimmer reflection column on water
  ctx.save();
  for (let row = 0; row < 14; row++) {
    const ry = WATER_Y + 8 + row * 12;
    const wobble = Math.sin(elapsed * 2.8 + row * 0.7) * (4 + row * 0.6);
    const rw = Math.max(10, 42 - row * 1.9 + Math.cos(elapsed * 2.1 + row) * 5);
    const alpha = clamp((1 - row / 15) * (0.45 + dayProgress * 0.28), 0.06, 0.65);
    ctx.fillStyle = `rgba(255, 212, 128, ${alpha})`;
    drawRoundedRect(ctx, LANTERN_POS_X - rw / 2 + wobble, ry, rw, 3.2, 1.6);
    ctx.fill();
  }
  ctx.restore();

  // Sloping rocky seabed silhouette
  ctx.fillStyle = '#09111f';
  ctx.beginPath();
  ctx.moveTo(0, VIRTUAL_HEIGHT);
  ctx.lineTo(0, 536);
  ctx.lineTo(PIER_EDGE_X + 120, 540);
  ctx.lineTo(shallowEnd, 548);
  ctx.quadraticCurveTo(shallowEnd + 45, 588, shallowEnd + 68, 614);
  ctx.lineTo(midEnd, 622);
  ctx.quadraticCurveTo(midEnd + 42, 658, midEnd + 65, 682);
  ctx.lineTo(deepEnd, 686);
  ctx.lineTo(VIRTUAL_WIDTH, 686);
  ctx.lineTo(VIRTUAL_WIDTH, VIRTUAL_HEIGHT);
  ctx.closePath();
  ctx.fill();

  // Seabed rim highlight
  ctx.strokeStyle = 'rgba(116, 174, 214, 0.22)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 536);
  ctx.lineTo(PIER_EDGE_X + 120, 540);
  ctx.lineTo(shallowEnd, 548);
  ctx.quadraticCurveTo(shallowEnd + 45, 588, shallowEnd + 68, 614);
  ctx.lineTo(midEnd, 622);
  ctx.quadraticCurveTo(midEnd + 42, 658, midEnd + 65, 682);
  ctx.lineTo(deepEnd, 686);
  ctx.lineTo(VIRTUAL_WIDTH, 686);
  ctx.stroke();

  // Ambient fish shadows swimming inside their bands
  for (const af of props.ambientFish) {
    const isNight = dayProgress >= NIGHTFALL_PROGRESS;
    const insideLantern = af.x <= lanternEdgeX;
    if (af.rareGlow && (!isNight || !insideLantern)) continue;

    ctx.save();
    ctx.translate(af.x, af.y + Math.sin(af.phase) * 3);
    ctx.scale(af.dir, 1);
    ctx.fillStyle = af.rareGlow
      ? 'rgba(110, 243, 214, 0.34)'
      : 'rgba(8, 18, 36, 0.56)';
    ctx.beginPath();
    ctx.ellipse(0, 0, af.len * 0.55, af.len * 0.22, 0, 0, Math.PI * 2);
    ctx.moveTo(-af.len * 0.46, 0);
    ctx.lineTo(-af.len * 0.78, -af.len * 0.22);
    ctx.lineTo(-af.len * 0.78, af.len * 0.22);
    ctx.closePath();
    ctx.fill();
    if (af.rareGlow) {
      ctx.fillStyle = 'rgba(255, 209, 102, 0.8)';
      ctx.beginPath();
      ctx.arc(af.len * 0.32, -1, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Water surface wave line & dusk highlights
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  for (let x = 0; x <= VIRTUAL_WIDTH; x += 24) {
    const wy = WATER_Y + Math.sin(x * 0.025 + elapsed * 2.2) * 2.5;
    ctx.lineTo(x, wy);
  }
  ctx.strokeStyle = mixHex('rgba(255, 198, 146, 0.72)', 'rgba(130, 178, 224, 0.55)', duskToDark);
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Horizontal surface ripples
  for (const r of props.ripples) {
    const alpha = 0.08 + 0.08 * Math.sin(r.phase);
    ctx.strokeStyle = `rgba(176, 224, 255, ${alpha})`;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(r.x, r.y);
    ctx.lineTo(r.x + r.len, r.y);
    ctx.stroke();
  }
  ctx.restore();

  // Lantern range reach marker kept cleanly near lower water column (clear of surface fish)
  const clampedEdgeX = clamp(lanternEdgeX, PIER_EDGE_X + 120, VIRTUAL_WIDTH - 40);
  ctx.save();
  ctx.setLineDash([5, 5]);
  ctx.strokeStyle = dayProgress >= NIGHTFALL_PROGRESS
    ? 'rgba(255, 209, 102, 0.55)'
    : 'rgba(255, 209, 102, 0.28)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(clampedEdgeX, WATER_Y + 4);
  ctx.lineTo(clampedEdgeX, 640);
  ctx.stroke();
  ctx.setLineDash([]);

  drawRoundedRect(ctx, clampedEdgeX - 54, 642, 108, 22, 11);
  ctx.fillStyle = 'rgba(24, 16, 12, 0.88)';
  ctx.fill();
  ctx.strokeStyle = dayProgress >= NIGHTFALL_PROGRESS ? PALETTE.rareGold : 'rgba(230, 184, 92, 0.45)';
  ctx.lineWidth = 1.2;
  ctx.stroke();
  drawCenteredText(
    ctx,
    `LIGHT ${lanternRangePx}px`,
    clampedEdgeX,
    653,
    `bold 10px ${FONT_UI}`,
    dayProgress >= NIGHTFALL_PROGRESS ? PALETTE.rareGold : PALETTE.cream,
  );
  ctx.restore();

  // Three Water Depth Bands ruler along seabed floor (120-250 / 250-390 / 390-520px)
  for (const zone of DEPTH_ZONES) {
    const x1 = PIER_EDGE_X + zone.minDist;
    const x2 = PIER_EDGE_X + zone.maxDist;
    const cx = (x1 + x2) / 2;
    const isTargeted = showTargetColumn && cast.zone && cast.zone.id === zone.id;

    ctx.save();
    ctx.strokeStyle = isTargeted ? zone.accent : 'rgba(180, 212, 240, 0.24)';
    ctx.lineWidth = isTargeted ? 2 : 1;
    ctx.setLineDash([4, 6]);
    ctx.beginPath();
    ctx.moveTo(x1, WATER_Y + 6);
    ctx.lineTo(x1, 668);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x2, WATER_Y + 6);
    ctx.lineTo(x2, 668);
    ctx.stroke();
    ctx.setLineDash([]);

    const pillW = x2 - x1 - 10;
    const pillH = 26;
    const pillY = 678;
    drawRoundedRect(ctx, cx - pillW / 2, pillY, pillW, pillH, 13);
    ctx.fillStyle = isTargeted ? 'rgba(24, 38, 66, 0.94)' : 'rgba(10, 18, 34, 0.84)';
    ctx.fill();
    ctx.strokeStyle = isTargeted ? zone.accent : 'rgba(130, 168, 210, 0.35)';
    ctx.lineWidth = isTargeted ? 2 : 1.2;
    ctx.stroke();

    drawCenteredText(
      ctx,
      `${zone.label} ${zone.minDist}–${zone.maxDist}px`,
      cx,
      pillY + pillH / 2,
      `bold 11px ${FONT_UI}`,
      isTargeted ? '#ffffff' : '#bfd4ee',
      { maxWidth: pillW - 12 },
    );
    ctx.restore();
  }
}

function drawPierAndLantern(ctx, props, state, elapsed) {
  const lanternLevel = state.upgrades.lantern;
  const glowRadius = 86 + lanternLevel * 24;

  // Pier wooden pilings going into water
  const pilingXs = [44, 136, 232];
  for (const px of pilingXs) {
    ctx.fillStyle = '#24160f';
    ctx.fillRect(px - 9, PIER_DECK_Y + 14, 18, 218);
    ctx.fillStyle = 'rgba(255, 198, 128, 0.08)';
    ctx.fillRect(px - 9, PIER_DECK_Y + 14, 4, 218);
    // Wet waterline darkening
    ctx.fillStyle = 'rgba(6, 14, 28, 0.6)';
    ctx.fillRect(px - 9, WATER_Y - 4, 18, 175);
  }

  // Pier cross-beam & deck planks
  ctx.fillStyle = '#382216';
  ctx.fillRect(0, PIER_DECK_Y, PIER_EDGE_X, 20);
  ctx.fillStyle = '#5a3824';
  ctx.fillRect(0, PIER_DECK_Y, PIER_EDGE_X, 6);
  ctx.strokeStyle = '#1b0f0a';
  ctx.lineWidth = 1.5;
  for (let x = 22; x < PIER_EDGE_X; x += 26) {
    ctx.beginPath();
    ctx.moveTo(x, PIER_DECK_Y);
    ctx.lineTo(x, PIER_DECK_Y + 18);
    ctx.stroke();
  }
  ctx.strokeStyle = '#754b31';
  ctx.strokeRect(0, PIER_DECK_Y, PIER_EDGE_X, 20);

  // Wooden bait crate & fish creel basket on pier
  drawWoodPanel(ctx, 74, PIER_DECK_Y - 26, 36, 26, { radius: 4, shadow: false });
  drawWoodPanel(ctx, 114, PIER_DECK_Y - 20, 26, 20, { radius: 6, fillTop: '#7a512d', fillBottom: '#4a2e16', shadow: false });

  // Lantern wooden post and iron hook arm
  ctx.fillStyle = '#2b1a11';
  ctx.fillRect(LANTERN_POST_X - 4, LANTERN_POS_Y - 28, 8, PIER_DECK_Y - (LANTERN_POS_Y - 28));
  ctx.strokeStyle = '#3d2c24';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(LANTERN_POST_X, LANTERN_POS_Y - 22);
  ctx.quadraticCurveTo(LANTERN_POST_X + 14, LANTERN_POS_Y - 26, LANTERN_POS_X + 16, LANTERN_POS_Y - 12);
  ctx.stroke();

  // Warm radial lantern glow halo
  const swayX = Math.sin(elapsed * 1.8) * 1.6;
  const lx = LANTERN_POS_X + swayX;
  const ly = LANTERN_POS_Y;
  const flicker = 0.94 + Math.sin(elapsed * 7.5) * 0.06;

  const halo = ctx.createRadialGradient(lx, ly, 6, lx, ly, glowRadius * flicker);
  halo.addColorStop(0, 'rgba(255, 240, 178, 0.92)');
  halo.addColorStop(0.24, 'rgba(255, 196, 92, 0.48)');
  halo.addColorStop(0.6, 'rgba(255, 140, 48, 0.16)');
  halo.addColorStop(1, 'rgba(255, 120, 30, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(lx, ly, glowRadius * flicker, 0, Math.PI * 2);
  ctx.fill();

  // Lantern brass housing
  ctx.fillStyle = '#2b1c14';
  ctx.fillRect(lx - 7, ly - 11, 14, 4);
  ctx.fillRect(lx - 8, ly + 8, 16, 4);
  ctx.fillStyle = '#ffe599';
  ctx.fillRect(lx - 5, ly - 7, 10, 15);
  ctx.strokeStyle = '#d49a3a';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(lx - 5, ly - 7, 10, 15);

  // Fluttering lantern moths
  ctx.save();
  for (const m of props.moths) {
    const mx = lx + Math.cos(m.angle) * m.orbitR;
    const my = ly + Math.sin(m.angle * 1.3) * m.orbitY;
    ctx.fillStyle = 'rgba(255, 232, 168, 0.85)';
    ctx.beginPath();
    ctx.ellipse(mx - 1.5, my, m.size, m.size * 0.65, -0.4, 0, Math.PI * 2);
    ctx.ellipse(mx + 1.5, my, m.size, m.size * 0.65, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function getAnglerPose(state, elapsed) {
  const { mode, cast, reel } = state;
  let lean = 0; // radians, negative = leaning back, positive = leaning forward
  let rodAngleDeg = -34; // degrees from +X axis (negative = pointing up-right)
  let rodBend = 0;

  if (mode === 'charge') {
    const c = cast.charge / 100;
    lean = -0.14 - c * 0.18;
    rodAngleDeg = -112 - c * 28; // coiled backward for cast!
    rodBend = 0.12 * c;
  } else if (mode === 'cast') {
    const t = clamp(cast.flightProgress, 0, 1);
    lean = lerp(-0.18, 0.16, t);
    rodAngleDeg = lerp(-125, -22, Math.min(1, t * 1.4));
    rodBend = 0.2;
  } else if (mode === 'wait') {
    lean = 0.04;
    rodAngleDeg = -40 + Math.sin(elapsed * 1.6) * 1.5;
    rodBend = 0.06;
  } else if (mode === 'bite') {
    lean = -0.12;
    rodAngleDeg = -58;
    rodBend = 0.18;
  } else if (mode === 'reel') {
    const tNorm = clamp(reel.tension / 100, 0, 1);
    const surgeShake = reel.isStruggling ? Math.sin(elapsed * 32) * 0.06 : 0;
    lean = -0.22 - tNorm * 0.14 + surgeShake;
    rodAngleDeg = -64 - tNorm * 14;
    rodBend = 0.35 + tNorm * 0.58 + (reel.isStruggling ? 0.15 : 0);
  } else if (mode === 'rare_card' || mode === 'catch_banner') {
    lean = -0.06;
    rodAngleDeg = -74;
    rodBend = 0.08;
  }

  return { lean, rodAngleDeg, rodBend };
}

function drawAnglerAndRod(ctx, state, elapsed) {
  const pose = getAnglerPose(state, elapsed);
  const baseX = ANGLER_X;
  const baseY = ANGLER_Y;

  ctx.save();
  ctx.translate(baseX, baseY);

  // Boots planted on pier planks
  ctx.fillStyle = '#1b110d';
  ctx.fillRect(-10, -10, 9, 10);
  ctx.fillRect(3, -10, 10, 10);

  // Torso pivots from hips
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(pose.lean);

  // Indigo fisher coat + warm lantern rim highlight
  ctx.fillStyle = '#1e304d';
  ctx.beginPath();
  ctx.moveTo(-12, 4);
  ctx.lineTo(-9, -30);
  ctx.lineTo(10, -30);
  ctx.lineTo(13, 4);
  ctx.closePath();
  ctx.fill();

  // Warm rim highlight on lantern-facing side
  ctx.strokeStyle = 'rgba(255, 204, 114, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(10, -29);
  ctx.lineTo(13, 3);
  ctx.stroke();

  // Scarf / collar
  ctx.fillStyle = '#b8493b';
  ctx.fillRect(-8, -32, 17, 5);

  // Head
  ctx.fillStyle = '#e5b892';
  ctx.beginPath();
  ctx.arc(1, -39, 8, 0, Math.PI * 2);
  ctx.fill();

  // Conical woven straw hat (斗笠)
  ctx.fillStyle = '#c89b54';
  ctx.beginPath();
  ctx.moveTo(-22, -40);
  ctx.lineTo(1, -55);
  ctx.lineTo(24, -40);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#735022';
  ctx.lineWidth = 1.6;
  ctx.stroke();

  // Arm holding rod handle
  const handX = 14;
  const handY = -20;
  ctx.strokeStyle = '#2d466b';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(5, -26);
  ctx.lineTo(handX, handY);
  ctx.stroke();

  // Fishing rod (curved dynamically with rodBend)
  const rodLen = 84 + (state.upgrades.rod - 1) * 5;
  const rad = (pose.rodAngleDeg * Math.PI) / 180;
  const straightTipX = handX + Math.cos(rad) * rodLen;
  const straightTipY = handY + Math.sin(rad) * rodLen;
  const tipDrop = pose.rodBend * 34;
  const tipPullX = pose.rodBend * 14;
  const tipX = straightTipX + tipPullX;
  const tipY = straightTipY + tipDrop;
  const ctrlX = (handX + straightTipX) * 0.52;
  const ctrlY = (handY + straightTipY) * 0.52 + pose.rodBend * 8;

  ctx.strokeStyle = '#cfa05e';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.moveTo(handX - 8 * Math.cos(rad), handY - 8 * Math.sin(rad));
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();

  // Brass reel spool near hand
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(handX + 5 * Math.cos(rad), handY + 5 * Math.sin(rad), 4.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
  ctx.restore();

  // Compute world-space rod tip coordinates for line rendering
  const cosL = Math.cos(pose.lean);
  const sinL = Math.sin(pose.lean);
  const localTipX = 14 + Math.cos((pose.rodAngleDeg * Math.PI) / 180) * (84 + (state.upgrades.rod - 1) * 5) + pose.rodBend * 14;
  const localTipY = -20 + Math.sin((pose.rodAngleDeg * Math.PI) / 180) * (84 + (state.upgrades.rod - 1) * 5) + pose.rodBend * 34;

  const worldTipX = baseX + (localTipX * cosL - localTipY * sinL);
  const worldTipY = baseY - 14 + (localTipX * sinL + localTipY * cosL);
  return { tipX: worldTipX, tipY: worldTipY };
}

/**
 * Draws any of the 12 fish species procedurally with distinguishable shapes and patterns.
 */
export function drawProceduralFish(ctx, species, x, y, scale = 1, flipX = false, swimPhase = 0) {
  const c = species.colors;
  const tailWag = Math.sin(swimPhase) * 4;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flipX ? -scale : scale, scale);

  // Body geometry by silhouette class
  let bodyLen = 34;
  let bodyH = 11;
  if (species.shape === 'slender') {
    bodyLen = 30;
    bodyH = 7;
  } else if (species.shape === 'oval') {
    bodyLen = 32;
    bodyH = 15;
  } else if (species.shape === 'broadhead') {
    bodyLen = 34;
    bodyH = 12;
  } else if (species.shape === 'chunky') {
    bodyLen = 38;
    bodyH = 14;
  } else if (species.shape === 'veilfin') {
    bodyLen = 38;
    bodyH = 13;
  } else if (species.shape === 'heavy') {
    bodyLen = 44;
    bodyH = 16;
  } else if (species.shape === 'ribbon') {
    bodyLen = 58;
    bodyH = 7.5;
  } else if (species.shape === 'armoured') {
    bodyLen = 50;
    bodyH = 17;
  }

  // Tail fin
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  if (species.shape === 'veilfin') {
    ctx.moveTo(-bodyLen * 0.78, 0);
    ctx.quadraticCurveTo(-bodyLen * 1.25, -bodyH * 1.45 + tailWag, -bodyLen * 1.48, -bodyH * 0.65 + tailWag);
    ctx.quadraticCurveTo(-bodyLen * 1.15, 0, -bodyLen * 1.48, bodyH * 0.85 + tailWag);
    ctx.quadraticCurveTo(-bodyLen * 1.18, bodyH * 1.4 + tailWag, -bodyLen * 0.78, 0);
  } else if (species.shape === 'ribbon') {
    ctx.moveTo(-bodyLen * 0.75, 0);
    ctx.lineTo(-bodyLen * 1.22, -4 + tailWag);
    ctx.lineTo(-bodyLen * 1.22, 4 + tailWag);
  } else {
    ctx.moveTo(-bodyLen * 0.78, 0);
    ctx.lineTo(-bodyLen * 1.14, -bodyH * 0.8 + tailWag);
    ctx.lineTo(-bodyLen * 1.0, tailWag * 0.4);
    ctx.lineTo(-bodyLen * 1.14, bodyH * 0.8 + tailWag);
  }
  ctx.closePath();
  ctx.fill();

  // Dorsal fin(s)
  ctx.fillStyle = c.fin;
  ctx.beginPath();
  if (species.pattern === 'crest') {
    // Moonfin crimson crest plume!
    ctx.moveTo(bodyLen * 0.55, -bodyH * 0.7);
    ctx.quadraticCurveTo(bodyLen * 0.35, -bodyH * 2.8, -bodyLen * 0.05, -bodyH * 1.9);
    ctx.lineTo(-bodyLen * 0.65, -bodyH * 0.9);
    ctx.lineTo(-bodyLen * 0.5, -bodyH * 0.4);
    ctx.closePath();
  } else if (species.shape === 'armoured') {
    // Crown Leviathan golden spines
    ctx.moveTo(bodyLen * 0.55, -bodyH * 0.75);
    ctx.lineTo(bodyLen * 0.38, -bodyH * 1.65);
    ctx.lineTo(bodyLen * 0.12, -bodyH * 0.95);
    ctx.lineTo(-bodyLen * 0.1, -bodyH * 1.55);
    ctx.lineTo(-bodyLen * 0.38, -bodyH * 0.85);
    ctx.closePath();
  } else {
    ctx.moveTo(-bodyLen * 0.25, -bodyH * 0.75);
    ctx.quadraticCurveTo(0, -bodyH * 1.48, bodyLen * 0.22, -bodyH * 0.75);
    ctx.closePath();
  }
  ctx.fill();

  // Main fish torso gradient
  const grad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
  grad.addColorStop(0, c.dorsal);
  grad.addColorStop(0.55, c.body);
  grad.addColorStop(1, c.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  if (species.shape === 'ribbon') {
    const wave = Math.sin(swimPhase) * 2.5;
    ctx.moveTo(bodyLen * 0.9, 0);
    ctx.quadraticCurveTo(bodyLen * 0.2, -bodyH, -bodyLen * 0.85, -bodyH * 0.45 + wave);
    ctx.lineTo(-bodyLen * 0.85, bodyH * 0.45 + wave);
    ctx.quadraticCurveTo(bodyLen * 0.2, bodyH, bodyLen * 0.9, 0);
  } else if (species.shape === 'broadhead') {
    ctx.moveTo(bodyLen * 0.92, 0);
    ctx.quadraticCurveTo(bodyLen * 0.55, -bodyH * 1.15, -bodyLen * 0.85, -bodyH * 0.36);
    ctx.lineTo(-bodyLen * 0.85, bodyH * 0.36);
    ctx.quadraticCurveTo(bodyLen * 0.55, bodyH * 1.15, bodyLen * 0.92, 0);
  } else {
    ctx.ellipse(0, 0, bodyLen * 0.88, bodyH, 0, 0, Math.PI * 2);
  }
  ctx.fill();

  // Distinct species markings
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = c.stripe;
  ctx.fillStyle = c.stripe;
  if (species.pattern === 'lateral') {
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-bodyLen * 0.7, -1);
    ctx.lineTo(bodyLen * 0.65, -1);
    ctx.stroke();
  } else if (species.pattern === 'bars') {
    for (let bx = -bodyLen * 0.45; bx <= bodyLen * 0.38; bx += 8) {
      ctx.fillRect(bx, -bodyH, 3.2, bodyH * 2);
    }
  } else if (species.pattern === 'mottled') {
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.arc(i * 11, -3 + (i % 2) * 4, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'goldline') {
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-bodyLen * 0.68, 0);
    ctx.lineTo(bodyLen * 0.58, -2);
    ctx.stroke();
  } else if (species.pattern === 'wavy') {
    ctx.lineWidth = 2;
    for (let sx = -bodyLen * 0.55; sx <= bodyLen * 0.45; sx += 7) {
      ctx.beginPath();
      ctx.moveTo(sx, -bodyH);
      ctx.quadraticCurveTo(sx + 4, -bodyH * 0.35, sx - 2, 0);
      ctx.stroke();
    }
  } else if (species.pattern === 'lattice') {
    ctx.globalAlpha = 0.35;
    ctx.lineWidth = 1.2;
    for (let sx = -bodyLen * 0.5; sx <= bodyLen * 0.4; sx += 7) {
      ctx.beginPath();
      ctx.moveTo(sx, -bodyH * 0.7);
      ctx.lineTo(sx + 6, bodyH * 0.6);
      ctx.stroke();
    }
  } else if (species.pattern === 'spots') {
    for (const [sx, sy, sr] of [[-12, -3, 2.2], [-4, -6, 2], [4, -2, 2.5], [12, -5, 2], [-18, 1, 1.8], [16, 2, 1.9]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, sr, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.pattern === 'koi') {
    ctx.fillStyle = '#e84826';
    ctx.beginPath();
    ctx.ellipse(-8, -3, 11, 6.5, 0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(14, -4, 8, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#241914';
    ctx.beginPath();
    ctx.arc(2, 2, 3.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (species.pattern === 'rings') {
    ctx.lineWidth = 1.8;
    for (const [sx, sy] of [[-14, -3], [0, -5], [14, -2], [-6, 4], [9, 5]]) {
      ctx.beginPath();
      ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
      ctx.stroke();
    }
  } else if (species.pattern === 'biolum') {
    ctx.fillStyle = '#6ef3d6';
    for (let sx = -bodyLen * 0.52; sx <= bodyLen * 0.4; sx += 11) {
      ctx.beginPath();
      ctx.arc(sx, 1, 2.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Pectoral side fin
  ctx.fillStyle = c.fin;
  ctx.globalAlpha = 0.88;
  ctx.beginPath();
  ctx.moveTo(bodyLen * 0.25, 2);
  ctx.lineTo(bodyLen * 0.02, bodyH * 0.85);
  ctx.lineTo(bodyLen * 0.34, bodyH * 0.6);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = 1;

  // Eye & gill detail
  const eyeX = bodyLen * 0.56;
  const eyeY = -bodyH * 0.22;
  ctx.fillStyle = species.rarity === 'rare' ? '#ffe07d' : '#fff8e8';
  ctx.beginPath();
  ctx.arc(eyeX, eyeY, Math.max(2.6, bodyH * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#111622';
  ctx.beginPath();
  ctx.arc(eyeX + 0.8, eyeY, Math.max(1.3, bodyH * 0.11), 0, Math.PI * 2);
  ctx.fill();

  // Crown Leviathan lantern lure antenna
  if (species.pattern === 'biolum') {
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(bodyLen * 0.72, -bodyH * 0.45);
    ctx.quadraticCurveTo(bodyLen * 1.05, -bodyH * 1.15, bodyLen * 1.18, -bodyH * 0.45);
    ctx.stroke();
    ctx.fillStyle = '#6ef3d6';
    ctx.beginPath();
    ctx.arc(bodyLen * 1.18, -bodyH * 0.45, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawFishingAction(ctx, state, rodTip, elapsed) {
  const { mode, cast, reel } = state;

  if (mode === 'charge') {
    const pts = getCastArcPoints(rodTip.tipX, rodTip.tipY, cast.targetX, WATER_Y, 20);
    ctx.save();
    ctx.setLineDash([6, 6]);
    ctx.strokeStyle = 'rgba(255, 222, 138, 0.88)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
    ctx.stroke();
    ctx.setLineDash([]);

    // Landing target rings
    ctx.strokeStyle = cast.zone.accent;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.ellipse(cast.targetX, WATER_Y + 2, 16, 5.5, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Charge bar & landing distance pill near angler
    const barX = 110;
    const barY = 186;
    const barW = 148;
    const barH = 44;
    drawWoodPanel(ctx, barX, barY, barW, barH, { radius: 8 });
    drawCenteredText(
      ctx,
      `POWER ${Math.round(cast.charge)}% · ${Math.round(cast.castDist)}px`,
      barX + barW / 2,
      barY + 14,
      `bold 11px ${FONT_UI}`,
      PALETTE.cream,
    );
    drawRoundedRect(ctx, barX + 12, barY + 26, barW - 24, 9, 4.5);
    ctx.fillStyle = '#140c08';
    ctx.fill();
    const fillW = Math.max(4, ((barW - 24) * cast.charge) / 100);
    drawRoundedRect(ctx, barX + 12, barY + 26, fillW, 9, 4.5);
    ctx.fillStyle = cast.zone.accent;
    ctx.fill();

    // Target zone floating tag above water landing point
    drawWoodPanel(ctx, cast.targetX - 58, WATER_Y - 62, 116, 26, { radius: 8, border: cast.zone.accent });
    drawCenteredText(
      ctx,
      `${cast.zone.label} · ${cast.zone.depthLabel}`,
      cast.targetX,
      WATER_Y - 49,
      `bold 11px ${FONT_UI}`,
      '#ffffff',
    );
    ctx.restore();
    return;
  }

  if (mode === 'cast') {
    const pts = getCastArcPoints(rodTip.tipX, rodTip.tipY, cast.targetX, WATER_Y, 20);
    const idx = Math.min(pts.length - 1, Math.floor(cast.flightProgress * (pts.length - 1)));
    const bob = pts[idx];
    ctx.save();
    ctx.strokeStyle = 'rgba(235, 240, 248, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.quadraticCurveTo((rodTip.tipX + bob.x) * 0.5, Math.min(rodTip.tipY, bob.y) - 18, bob.x, bob.y);
    ctx.stroke();

    ctx.fillStyle = '#e84a3c';
    ctx.beginPath();
    ctx.arc(bob.x, bob.y, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (mode === 'wait' || mode === 'bite') {
    const bobX = cast.bobberX;
    const bobDip = mode === 'bite' ? 9 + Math.sin(elapsed * 26) * 3 : Math.sin(elapsed * 3.1) * 2.2;
    const bobY = WATER_Y + bobDip;

    ctx.save();
    // Slack curved fishing line
    ctx.strokeStyle = 'rgba(232, 240, 250, 0.82)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.quadraticCurveTo((rodTip.tipX + bobX) * 0.52, (rodTip.tipY + bobY) * 0.55 + 22, bobX, bobY - 4);
    ctx.stroke();

    // Expanding water rings around bobber
    const rippleR = mode === 'bite' ? 18 + ((elapsed * 24) % 18) : 10 + Math.sin(elapsed * 2.4) * 3;
    ctx.strokeStyle = mode === 'bite' ? 'rgba(255, 209, 102, 0.85)' : 'rgba(180, 224, 255, 0.45)';
    ctx.lineWidth = mode === 'bite' ? 2.2 : 1.3;
    ctx.beginPath();
    ctx.ellipse(bobX, WATER_Y + 2, rippleR, rippleR * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Bobber float
    ctx.fillStyle = '#fff5dc';
    ctx.beginPath();
    ctx.arc(bobX, bobY, 6, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#e84a3c';
    ctx.beginPath();
    ctx.arc(bobX, bobY, 6, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(bobX - 1.5, bobY - 11, 3, 6);

    if (mode === 'bite') {
      // Vivid "!" alert badge above bobber
      drawWoodPanel(ctx, bobX - 24, WATER_Y - 68, 48, 36, {
        radius: 10,
        fillTop: '#b83227',
        fillBottom: '#6b1914',
        border: '#ffd166',
      });
      drawCenteredText(ctx, '!', bobX, WATER_Y - 50, `bold 24px ${FONT_UI}`, '#ffe787');
    }
    ctx.restore();
    return;
  }

  if (mode === 'reel' && reel.encounter) {
    const startX = cast.bobberX;
    // Fish pulls horizontally & moves closer as progress rises
    const pullX = lerp(startX, PIER_EDGE_X + 95, reel.progress * 0.62) + (reel.isStruggling ? Math.sin(reel.fishSwimPhase * 1.4) * 14 : 0);
    const waterEntryX = clamp(lerp(rodTip.tipX, pullX, 0.68), PIER_EDGE_X + 60, pullX);
    const fishY = WATER_Y + Math.max(24, reel.fishDepthOffset);

    ctx.save();
    // Taut line color reflects tension zone
    let lineColor = '#e8f4ff';
    if (reel.tension > 85) lineColor = PALETTE.dangerRed;
    else if (reel.tension >= 58) lineColor = PALETTE.warnYellow;

    ctx.strokeStyle = lineColor;
    ctx.lineWidth = reel.isStruggling ? 2.4 : 1.8;
    ctx.beginPath();
    ctx.moveTo(rodTip.tipX, rodTip.tipY);
    ctx.lineTo(waterEntryX, WATER_Y + 2);
    ctx.lineTo(pullX + 18, fishY);
    ctx.stroke();

    // Splash rings & foam trails where line cuts water + fish thrashes
    const splashSpread = reel.isStruggling ? 28 : 15;
    ctx.strokeStyle = 'rgba(225, 245, 255, 0.82)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(waterEntryX, WATER_Y + 2, splashSpread, splashSpread * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(225, 245, 255, 0.42)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.ellipse(waterEntryX, WATER_Y + 2, splashSpread + 12, (splashSpread + 12) * 0.26, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Wake foam streaks behind struggling fish
    if (reel.isStruggling) {
      ctx.strokeStyle = 'rgba(205, 240, 255, 0.45)';
      ctx.lineWidth = 1.8;
      for (let w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.moveTo(pullX + 26, fishY + w * 6);
        ctx.lineTo(pullX + 48 + Math.abs(w) * 6, fishY + w * 9);
        ctx.stroke();
      }
    }

    // Water splash droplets during struggle / active reel
    const dropletCount = reel.isStruggling ? 9 : 4;
    for (let i = 0; i < dropletCount; i++) {
      const ang = -Math.PI * (0.15 + (i / Math.max(1, dropletCount - 1)) * 0.7);
      const dist = (reel.isStruggling ? 18 : 9) + ((elapsed * 40 + i * 7) % 14);
      const dx = waterEntryX + Math.cos(ang) * dist;
      const dy = WATER_Y + Math.sin(ang) * dist * 0.9;
      ctx.fillStyle = 'rgba(224, 246, 255, 0.85)';
      ctx.beginPath();
      ctx.arc(dx, dy, reel.isStruggling ? 2.6 : 1.8, 0, Math.PI * 2);
      ctx.fill();
    }

    // Hooked fish fighting on the end of the line
    drawProceduralFish(
      ctx,
      reel.encounter.species,
      pullX,
      fishY,
      0.95,
      true,
      reel.fishSwimPhase,
    );
    ctx.restore();
  }
}

export function renderWorld(ctx, props, state, elapsed) {
  drawSkyAndMountains(ctx, props, state.dayProgress, elapsed);
  drawWaterAndBands(ctx, props, state, elapsed);
  drawPierAndLantern(ctx, props, state, elapsed);
  const rodTip = drawAnglerAndRod(ctx, state, elapsed);
  drawFishingAction(ctx, state, rodTip, elapsed);
}
