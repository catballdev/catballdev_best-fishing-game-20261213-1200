// HUD renderer for Lantern Tide:
// Top wood plaque (CATCH n, DAY WORTH n, Sunset->Night bar, GUIDE n/12, COINS), top-right controls,
// right-column recent 5 catch log (NEW badge), curved tension arc gauge near rod, and rare unlock card.

import {
  DAY_DURATION_SEC,
  FONT_UI,
  NIGHTFALL_PROGRESS,
  PALETTE,
  TENSION_SAFE_MAX,
  TENSION_SAFE_MIN,
  VIRTUAL_HEIGHT,
  VIRTUAL_WIDTH,
  clamp,
} from './config.js';
import {
  drawCenteredText,
  drawProceduralFish,
  drawRoundedRect,
  drawWoodPanel,
} from './render.js';

function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

export function getHudButtonRects() {
  return {
    packUp: { x: 922, y: 14, w: 92, h: 52, label: 'PACK UP' },
    pause: { x: 1020, y: 14, w: 76, h: 52, label: 'PAUSE' },
    mute: { x: 1102, y: 14, w: 72, h: 52, label: 'MUTE' },
    restart: { x: 1180, y: 14, w: 80, h: 52, label: 'RESET' },
    cardContinue: { x: 520, y: 500, w: 240, h: 42, label: 'CONTINUE' },
  };
}

function drawTopBar(ctx, state, hoverId) {
  // Left-center main HUD plaque (stays completely in the sky, y = 14..66)
  const px = 20;
  const py = 14;
  const pw = 890;
  const ph = 52;
  drawWoodPanel(ctx, px, py, pw, ph, { radius: 10 });

  // Vertical brass dividers
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.28)';
  ctx.lineWidth = 1.5;
  for (const dx of [136, 304, 650, 774]) {
    ctx.beginPath();
    ctx.moveTo(px + dx, py + 10);
    ctx.lineTo(px + dx, py + ph - 10);
    ctx.stroke();
  }

  // CATCH count
  drawCenteredText(ctx, `CATCH ${state.dayCatchCount}`, px + 68, py + ph / 2, `bold 15px ${FONT_UI}`, PALETTE.cream, {
    shadowColor: 'rgba(0,0,0,0.6)',
  });

  // DAY WORTH total
  drawCenteredText(ctx, `DAY WORTH ${state.dayWorth}g`, px + 220, py + ph / 2, `bold 15px ${FONT_UI}`, PALETTE.rareGold, {
    shadowColor: 'rgba(0,0,0,0.6)',
  });

  // Sunset -> Night progress bar
  const barX = px + 324;
  const barW = 248;
  const barY = py + 26;
  const barH = 12;
  const isDark = state.dayProgress >= NIGHTFALL_PROGRESS;
  const remSec = Math.max(0, DAY_DURATION_SEC - state.dayTime);

  drawCenteredText(
    ctx,
    isDark ? `NIGHTFALL · ${formatClock(remSec)}` : `SUNSET → NIGHT · ${formatClock(remSec)}`,
    barX + barW / 2,
    py + 14,
    `bold 11px ${FONT_UI}`,
    isDark ? '#b7c9ff' : '#ffd19c',
  );

  // Track
  drawRoundedRect(ctx, barX, barY, barW, barH, 6);
  const trackGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  trackGrad.addColorStop(0, '#f48c42');
  trackGrad.addColorStop(0.54, '#6d4575');
  trackGrad.addColorStop(0.56, '#23366e');
  trackGrad.addColorStop(1, '#0c1433');
  ctx.fillStyle = trackGrad;
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 224, 160, 0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Night threshold marker at 55%
  const nightMarkX = barX + barW * NIGHTFALL_PROGRESS;
  ctx.strokeStyle = 'rgba(255, 240, 200, 0.8)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(nightMarkX, barY - 2);
  ctx.lineTo(nightMarkX, barY + barH + 2);
  ctx.stroke();

  // Pip
  const pipX = barX + clamp(state.dayProgress, 0, 1) * barW;
  ctx.fillStyle = isDark ? '#ffe599' : '#ffcf5c';
  ctx.beginPath();
  ctx.arc(pipX, barY + barH / 2, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#261710';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawCenteredText(
    ctx,
    isDark ? 'NIGHT' : 'DUSK',
    barX + barW + 30,
    barY + barH / 2,
    `bold 11px ${FONT_UI}`,
    isDark ? '#8fb6ff' : '#ffba73',
  );

  // GUIDE n/12
  drawCenteredText(
    ctx,
    `GUIDE ${state.discovered.size}/12`,
    px + 712,
    py + ph / 2,
    `bold 14px ${FONT_UI}`,
    '#9be8d8',
    { shadowColor: 'rgba(0,0,0,0.6)' },
  );

  // COINS
  drawCenteredText(
    ctx,
    `COINS ${state.coins}g`,
    px + 832,
    py + ph / 2,
    `bold 14px ${FONT_UI}`,
    PALETTE.cream,
    { shadowColor: 'rgba(0,0,0,0.6)' },
  );

  // Top-right buttons
  const rects = getHudButtonRects();
  const buttons = [
    { key: 'packUp', rect: rects.packUp, text: state.mode === 'shop' ? 'NEXT DAY' : 'PACK UP', active: state.mode === 'shop', accent: PALETTE.brass },
    { key: 'pause', rect: rects.pause, text: state.paused ? 'RESUME' : 'PAUSE', active: state.paused, accent: PALETTE.warnYellow },
    { key: 'mute', rect: rects.mute, text: state.muted ? 'MUTED' : 'SOUND', active: state.muted, accent: PALETTE.dangerRed },
    { key: 'restart', rect: rects.restart, text: 'RESET', active: false, accent: PALETTE.brassSoft },
  ];

  for (const btn of buttons) {
    const r = btn.rect;
    const hovered = hoverId === btn.key;
    drawWoodPanel(ctx, r.x, r.y, r.w, r.h, {
      radius: 10,
      fillTop: btn.active ? '#613c1d' : hovered ? '#4f311f' : '#3a2315',
      fillBottom: btn.active ? '#3c2210' : '#24140d',
      border: hovered || btn.active ? btn.accent : PALETTE.brassSoft,
    });
    drawCenteredText(
      ctx,
      btn.text,
      r.x + r.w / 2,
      r.y + r.h / 2,
      `bold 12px ${FONT_UI}`,
      btn.active ? '#fff5d4' : PALETTE.cream,
      { maxWidth: r.w - 14 },
    );
  }
}

function drawCatchLog(ctx, state) {
  const x = 972;
  const y = 78;
  const w = 288;
  const h = 282;
  drawWoodPanel(ctx, x, y, w, h, { radius: 12 });

  // Header strip
  drawRoundedRect(ctx, x + 8, y + 8, w - 16, 30, 7);
  ctx.fillStyle = 'rgba(20, 11, 7, 0.72)';
  ctx.fill();
  drawCenteredText(
    ctx,
    `CATCH LOG · RECENT ${Math.min(5, state.recentLog.length)}`,
    x + w / 2,
    y + 23,
    `bold 12px ${FONT_UI}`,
    PALETTE.brass,
  );

  if (state.recentLog.length === 0) {
    drawCenteredText(
      ctx,
      'Hold SPACE or Click to cast',
      x + w / 2,
      y + 148,
      `bold 13px ${FONT_UI}`,
      PALETTE.mutedText,
    );
    drawCenteredText(
      ctx,
      'Catch fish to log today\'s creel',
      x + w / 2,
      y + 172,
      `12px ${FONT_UI}`,
      'rgba(212, 190, 152, 0.72)',
    );
    return;
  }

  const entries = state.recentLog.slice(0, 5);
  entries.forEach((entry, idx) => {
    const ry = y + 46 + idx * 45;
    const rh = 40;
    const rx = x + 10;
    const rw = w - 20;

    drawRoundedRect(ctx, rx, ry, rw, rh, 7);
    ctx.fillStyle = entry.isRare ? 'rgba(66, 44, 24, 0.88)' : 'rgba(22, 13, 8, 0.68)';
    ctx.fill();
    ctx.strokeStyle = entry.isRare ? 'rgba(255, 209, 102, 0.55)' : 'rgba(184, 139, 61, 0.24)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Mini rarity badge dot
    ctx.fillStyle = entry.isRare ? PALETTE.rareGold : entry.rarity === 'uncommon' ? '#63d2d6' : '#9fb6cf';
    ctx.beginPath();
    ctx.arc(rx + 14, ry + rh / 2, 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Fish name (left-aligned with clean baseline centering)
    ctx.save();
    ctx.font = `bold 12px ${FONT_UI}`;
    ctx.fillStyle = PALETTE.cream;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    const nameMetrics = ctx.measureText(entry.name);
    const nameY = ry + 13 + (nameMetrics.actualBoundingBoxAscent - nameMetrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(entry.name, rx + 25, nameY, entry.isNew ? 132 : 168);

    ctx.font = `11px ${FONT_UI}`;
    ctx.fillStyle = PALETTE.mutedText;
    const subText = `${entry.sizeCm.toFixed(1)}cm · ${entry.price}g`;
    const subMetrics = ctx.measureText(subText);
    const subY = ry + 29 + (subMetrics.actualBoundingBoxAscent - subMetrics.actualBoundingBoxDescent) / 2;
    ctx.fillText(subText, rx + 25, subY);
    ctx.restore();

    if (entry.isNew) {
      const bw = 42;
      const bh = 20;
      const bx = rx + rw - bw - 8;
      const by = ry + (rh - bh) / 2;
      drawRoundedRect(ctx, bx, by, bw, bh, 10);
      ctx.fillStyle = PALETTE.newBadge;
      ctx.fill();
      drawCenteredText(ctx, 'NEW', bx + bw / 2, by + bh / 2, `bold 10px ${FONT_UI}`, '#ffffff');
    } else {
      drawCenteredText(
        ctx,
        `+${entry.price}g`,
        rx + rw - 28,
        ry + rh / 2,
        `bold 12px ${FONT_UI}`,
        PALETTE.rareGold,
      );
    }
  });
}

function drawTensionArcGauge(ctx, state) {
  if (state.mode !== 'reel' || !state.reel.encounter) return;
  const { reel } = state;

  // Positioned cleanly in sky right beside the fisherman's rod and clear of the lantern
  const cx = 408;
  const cy = 186;
  const r = 56;
  const startAngle = Math.PI * 0.78;
  const endAngle = Math.PI * 2.22;
  const span = endAngle - startAngle;

  drawWoodPanel(ctx, cx - 80, cy - 78, 160, 182, { radius: 14, border: reel.isStruggling ? PALETTE.dangerRed : PALETTE.brass });

  const angleFor = (pct) => startAngle + (clamp(pct, 0, 100) / 100) * span;

  // Arc zones: 0-15 slack, 15-58 safe green, 58-85 safe yellow, 85-100 danger red
  const segments = [
    [0, TENSION_SAFE_MIN, '#4c7399'],
    [TENSION_SAFE_MIN, 58, PALETTE.safeGreen],
    [58, TENSION_SAFE_MAX, PALETTE.warnYellow],
    [TENSION_SAFE_MAX, 100, PALETTE.dangerRed],
  ];

  ctx.save();
  ctx.lineCap = 'butt';
  ctx.lineWidth = 12;
  for (const [p1, p2, col] of segments) {
    ctx.strokeStyle = col;
    ctx.beginPath();
    ctx.arc(cx, cy, r, angleFor(p1), angleFor(p2));
    ctx.stroke();
  }

  // Safe zone boundary ticks (15 and 85)
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.5;
  for (const safeBoundary of [TENSION_SAFE_MIN, TENSION_SAFE_MAX]) {
    const a = angleFor(safeBoundary);
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * (r - 9), cy + Math.sin(a) * (r - 9));
    ctx.lineTo(cx + Math.cos(a) * (r + 9), cy + Math.sin(a) * (r + 9));
    ctx.stroke();
  }

  // Needle
  const na = angleFor(reel.tension);
  ctx.strokeStyle = '#fff5dc';
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx + Math.cos(na) * (r - 4), cy + Math.sin(na) * (r - 4));
  ctx.stroke();

  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(cx, cy, 6, 0, Math.PI * 2);
  ctx.fill();

  const tensionVal = Math.round(reel.tension);
  const inSafe = reel.tension >= TENSION_SAFE_MIN && reel.tension <= TENSION_SAFE_MAX;
  const statusText = reel.isStruggling ? 'SURGE!' : inSafe ? 'SAFE ZONE' : reel.tension < 15 ? 'TOO SLACK' : 'HIGH!';
  const statusColor = reel.isStruggling ? PALETTE.dangerRed : inSafe ? PALETTE.warnYellow : '#ffb4a8';

  drawCenteredText(ctx, `${tensionVal}`, cx, cy + 20, `bold 18px ${FONT_UI}`, '#ffffff');
  drawCenteredText(ctx, statusText, cx, cy + 38, `bold 10px ${FONT_UI}`, statusColor);

  // Reel Progress Bar at bottom of gauge plaque
  const pbX = cx - 64;
  const pbY = cy + 54;
  const pbW = 128;
  const pbH = 12;
  drawRoundedRect(ctx, pbX, pbY, pbW, pbH, 6);
  ctx.fillStyle = '#140c08';
  ctx.fill();
  const fillW = Math.max(4, pbW * clamp(reel.progress, 0, 1));
  drawRoundedRect(ctx, pbX, pbY, fillW, pbH, 6);
  ctx.fillStyle = inSafe ? '#63e6be' : '#64748b';
  ctx.fill();

  drawCenteredText(
    ctx,
    `REEL ${Math.round(reel.progress * 100)}%`,
    cx,
    pbY + 23,
    `bold 11px ${FONT_UI}`,
    PALETTE.cream,
  );
  ctx.restore();
}

function drawRareUnlockCard(ctx, state) {
  if ((state.mode !== 'rare_card' && state.mode !== 'catch_banner') || !state.lastCatch) return;
  const catchItem = state.lastCatch;

  // Dim backdrop softly
  ctx.save();
  ctx.fillStyle = 'rgba(6, 10, 22, 0.54)';
  ctx.fillRect(0, 74, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 74);

  const cw = 540;
  const ch = 430;
  const cx = VIRTUAL_WIDTH / 2 - cw / 2;
  const cy = 128;

  drawWoodPanel(ctx, cx, cy, cw, ch, {
    radius: 16,
    fillTop: '#3a2417',
    fillBottom: '#1c100a',
    border: catchItem.isRare ? PALETTE.rareGold : PALETTE.brass,
    lineWidth: 3,
  });

  // Top banner ribbon inside card
  const ribbonW = 280;
  const ribbonH = 30;
  const ribbonX = VIRTUAL_WIDTH / 2 - ribbonW / 2;
  const ribbonY = cy + 18;
  drawRoundedRect(ctx, ribbonX, ribbonY, ribbonW, ribbonH, 15);
  ctx.fillStyle = catchItem.isNew ? PALETTE.newBadge : PALETTE.brassSoft;
  ctx.fill();

  const headerTag = catchItem.isNew
    ? (catchItem.isRare ? 'NEW · RARE NIGHT CATCH' : 'NEW FIELD GUIDE ENTRY')
    : (catchItem.isRare ? 'RARE NIGHT CATCH' : 'CATCH LANDED');
  drawCenteredText(ctx, headerTag, VIRTUAL_WIDTH / 2, ribbonY + ribbonH / 2, `bold 13px ${FONT_UI}`, '#ffffff');

  // Species portrait medallion
  const medX = VIRTUAL_WIDTH / 2 - 190;
  const medY = cy + 62;
  const medW = 380;
  const medH = 152;
  drawRoundedRect(ctx, medX, medY, medW, medH, 14);
  const medGrad = ctx.createRadialGradient(VIRTUAL_WIDTH / 2, medY + medH / 2, 12, VIRTUAL_WIDTH / 2, medY + medH / 2, 185);
  medGrad.addColorStop(0, catchItem.isRare ? '#263a6e' : '#1b3556');
  medGrad.addColorStop(1, '#0b1428');
  ctx.fillStyle = medGrad;
  ctx.fill();
  ctx.strokeStyle = catchItem.isRare ? 'rgba(255, 209, 102, 0.7)' : 'rgba(130, 178, 224, 0.45)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  drawProceduralFish(ctx, catchItem.species, VIRTUAL_WIDTH / 2, medY + medH / 2, 2.25, false, 0.4);

  // Species Name & Flavor Note
  drawCenteredText(ctx, catchItem.name, VIRTUAL_WIDTH / 2, cy + 236, `bold 24px ${FONT_UI}`, PALETTE.cream);
  drawCenteredText(ctx, catchItem.species.note, VIRTUAL_WIDTH / 2, cy + 262, `12px ${FONT_UI}`, PALETTE.mutedText, {
    maxWidth: cw - 64,
  });

  // 3 centered stat boxes: SIZE / VALUE / RECORD + GUIDE
  const boxW = 152;
  const boxH = 66;
  const boxY = cy + 286;
  const gap = 16;
  const startX = VIRTUAL_WIDTH / 2 - (boxW * 3 + gap * 2) / 2;

  const stats = [
    { label: 'SIZE', value: `${catchItem.sizeCm.toFixed(1)} cm`, color: '#9be8d8' },
    { label: 'VALUE', value: `${catchItem.price}g`, color: PALETTE.rareGold },
    { label: 'BEST / GUIDE', value: `${catchItem.recordCm.toFixed(1)}cm · ${state.discovered.size}/12`, color: '#ffffff' },
  ];

  stats.forEach((st, idx) => {
    const bx = startX + idx * (boxW + gap);
    drawRoundedRect(ctx, bx, boxY, boxW, boxH, 10);
    ctx.fillStyle = 'rgba(14, 9, 6, 0.76)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.32)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCenteredText(ctx, st.label, bx + boxW / 2, boxY + 20, `bold 11px ${FONT_UI}`, PALETTE.mutedText);
    drawCenteredText(ctx, st.value, bx + boxW / 2, boxY + 45, `bold 15px ${FONT_UI}`, st.color, { maxWidth: boxW - 14 });
  });

  // Continue button
  const btn = getHudButtonRects().cardContinue;
  drawWoodPanel(ctx, btn.x, btn.y, btn.w, btn.h, {
    radius: 10,
    fillTop: '#6c4322',
    fillBottom: '#442812',
    border: PALETTE.rareGold,
  });
  drawCenteredText(ctx, 'CONTINUE  (SPACE / CLICK)', btn.x + btn.w / 2, btn.y + btn.h / 2, `bold 13px ${FONT_UI}`, '#ffffff');
  ctx.restore();
}

function drawStatusBanners(ctx, state) {
  if (state.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(5, 8, 18, 0.56)';
    ctx.fillRect(0, 74, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 74);
    drawWoodPanel(ctx, VIRTUAL_WIDTH / 2 - 170, 260, 340, 124, { radius: 14, border: PALETTE.warnYellow });
    drawCenteredText(ctx, 'PAUSED', VIRTUAL_WIDTH / 2, 304, `bold 28px ${FONT_UI}`, PALETTE.warnYellow);
    drawCenteredText(ctx, 'Press P or click RESUME to continue', VIRTUAL_WIDTH / 2, 348, `13px ${FONT_UI}`, PALETTE.cream);
    ctx.restore();
    return;
  }

  if (state.toastText && state.toastTimer > 0) {
    const bw = 380;
    const bh = 42;
    const bx = VIRTUAL_WIDTH / 2 - bw / 2;
    const by = 86;
    drawWoodPanel(ctx, bx, by, bw, bh, {
      radius: 10,
      fillTop: state.toastTone === 'danger' ? '#6b1d18' : '#3a2417',
      fillBottom: state.toastTone === 'danger' ? '#3d100d' : '#22140c',
      border: state.toastTone === 'danger' ? PALETTE.dangerRed : PALETTE.brass,
    });
    drawCenteredText(ctx, state.toastText, VIRTUAL_WIDTH / 2, by + bh / 2, `bold 14px ${FONT_UI}`, '#ffffff', {
      maxWidth: bw - 24,
    });
  }

  // Bottom-left compact control legend over pier pilings (out of open water)
  if (state.mode !== 'shop' && state.mode !== 'rare_card' && state.mode !== 'catch_banner') {
    const hx = 18;
    const hy = 678;
    const hw = 342;
    const hh = 26;
    drawRoundedRect(ctx, hx, hy, hw, hh, 13);
    ctx.fillStyle = 'rgba(10, 15, 28, 0.84)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    drawCenteredText(
      ctx,
      'HOLD SPACE / CLICK: CAST & REEL · E: SHOP · P: PAUSE',
      hx + hw / 2,
      hy + hh / 2,
      `bold 10px ${FONT_UI}`,
      PALETTE.mutedText,
    );
  }
}

export function renderHud(ctx, state, hoverId) {
  drawTopBar(ctx, state, hoverId);
  if (state.mode !== 'shop') {
    drawCatchLog(ctx, state);
    drawTensionArcGauge(ctx, state);
  }
  drawRareUnlockCard(ctx, state);
  drawStatusBanners(ctx, state);
}
