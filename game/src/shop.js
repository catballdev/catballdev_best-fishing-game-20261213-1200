// Day Summary Ledger & Harbor Gear Upgrade Shop overlay.
// Displays itemized day catches, total day worth, 12-species Field Guide grid, and Rod/Line/Bait/Lantern upgrades.

import { FONT_UI, PALETTE, UPGRADE_DEFS, VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './config.js';
import { FISH_SPECIES } from './fish-data.js';
import { drawCenteredText, drawProceduralFish, drawRoundedRect, drawWoodPanel } from './render.js';

export function getShopButtonRects() {
  const keys = ['rod', 'line', 'bait', 'lantern'];
  const upgradeCards = keys.map((key, idx) => {
    const col = idx % 2;
    const row = Math.floor(idx / 2);
    const x = 640 + col * 278;
    const y = 176 + row * 184;
    const w = 262;
    const h = 168;
    return {
      key,
      card: { x, y, w, h },
      buyBtn: { x: x + 26, y: y + 116, w: w - 52, h: 36 },
    };
  });

  return {
    upgradeCards,
    nextDayBtn: { x: 640, y: 562, w: 344, h: 48 },
    freshRunBtn: { x: 1000, y: 562, w: 180, h: 48 },
  };
}

export function renderShopOverlay(ctx, state, hoverId) {
  if (state.mode !== 'shop') return;

  ctx.save();
  ctx.fillStyle = 'rgba(5, 9, 20, 0.72)';
  ctx.fillRect(0, 74, VIRTUAL_WIDTH, VIRTUAL_HEIGHT - 74);

  const panelX = 64;
  const panelY = 86;
  const panelW = 1152;
  const panelH = 562;
  drawWoodPanel(ctx, panelX, panelY, panelW, panelH, {
    radius: 16,
    fillTop: '#362115',
    fillBottom: '#1c100a',
    border: PALETTE.brass,
    lineWidth: 2.5,
  });

  // Left Panel: Day Ledger + 12-Species Field Guide
  const leftX = 88;
  const leftW = 524;
  drawCenteredText(
    ctx,
    `EVENING ${state.dayNumber} · CREEL SUMMARY`,
    leftX + leftW / 2,
    118,
    `bold 19px ${FONT_UI}`,
    PALETTE.cream,
  );

  // Summary metric cards
  const metrics = [
    { label: 'CAUGHT TODAY', value: `${state.dayCatchCount} FISH`, color: PALETTE.cream },
    { label: 'DAY WORTH', value: `${state.dayWorth}g`, color: PALETTE.rareGold },
    { label: 'FIELD GUIDE', value: `${state.discovered.size} / 12`, color: '#9be8d8' },
  ];
  const mW = 164;
  const mH = 58;
  metrics.forEach((m, idx) => {
    const mx = leftX + idx * (mW + 16);
    const my = 142;
    drawRoundedRect(ctx, mx, my, mW, mH, 10);
    ctx.fillStyle = 'rgba(14, 9, 6, 0.76)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(230, 184, 92, 0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    drawCenteredText(ctx, m.label, mx + mW / 2, my + 18, `bold 10px ${FONT_UI}`, PALETTE.mutedText);
    drawCenteredText(ctx, m.value, mx + mW / 2, my + 40, `bold 16px ${FONT_UI}`, m.color);
  });

  // Today's Catch Ledger box
  const listY = 214;
  const listH = 190;
  drawRoundedRect(ctx, leftX, listY, leftW, listH, 10);
  ctx.fillStyle = 'rgba(14, 9, 6, 0.72)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.25)';
  ctx.lineWidth = 1;
  ctx.stroke();

  drawCenteredText(
    ctx,
    "TODAY'S LANDED CATCHES",
    leftX + leftW / 2,
    listY + 18,
    `bold 11px ${FONT_UI}`,
    PALETTE.brass,
  );

  if (state.dayCatches.length === 0) {
    drawCenteredText(
      ctx,
      'No fish landed this evening yet.',
      leftX + leftW / 2,
      listY + 104,
      `13px ${FONT_UI}`,
      PALETTE.mutedText,
    );
  } else {
    const shown = state.dayCatches.slice(0, 7);
    shown.forEach((c, idx) => {
      const ry = listY + 32 + idx * 22;
      drawRoundedRect(ctx, leftX + 12, ry, leftW - 24, 19, 5);
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(54, 34, 22, 0.55)' : 'rgba(34, 21, 14, 0.45)';
      ctx.fill();

      ctx.save();
      ctx.font = `bold 11px ${FONT_UI}`;
      ctx.textBaseline = 'alphabetic';
      ctx.fillStyle = c.isRare ? PALETTE.rareGold : PALETTE.cream;
      ctx.textAlign = 'left';
      const label = `${c.name}${c.isNew ? ' [NEW]' : ''}`;
      const lm = ctx.measureText(label);
      const ty = ry + 9.5 + (lm.actualBoundingBoxAscent - lm.actualBoundingBoxDescent) / 2;
      ctx.fillText(label, leftX + 22, ty, 240);

      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.mutedText;
      ctx.fillText(`${c.sizeCm.toFixed(1)} cm`, leftX + leftW - 92, ty);
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(212, 190, 152, 0.55)';
      ctx.fillText('·', leftX + leftW - 76, ty);
      ctx.textAlign = 'right';
      ctx.fillStyle = PALETTE.rareGold;
      ctx.fillText(`${c.price}g`, leftX + leftW - 22, ty);
      ctx.restore();
    });

    if (state.dayCatches.length > 7) {
      const extra = state.dayCatches.length - 7;
      drawCenteredText(
        ctx,
        `+ ${extra} more ${extra === 1 ? 'catch' : 'catches'} included in ${state.dayWorth}g total`,
        leftX + leftW / 2,
        listY + listH - 10,
        `10px ${FONT_UI}`,
        PALETTE.mutedText,
      );
    }
  }

  // 12-Species Field Guide Thumbnail Grid
  const guideY = 418;
  const guideH = 192;
  drawRoundedRect(ctx, leftX, guideY, leftW, guideH, 10);
  ctx.fillStyle = 'rgba(12, 18, 34, 0.78)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(130, 178, 224, 0.28)';
  ctx.lineWidth = 1;
  ctx.stroke();

  drawCenteredText(
    ctx,
    `HARBOR FIELD GUIDE (${state.discovered.size}/12 SPECIES)`,
    leftX + leftW / 2,
    guideY + 18,
    `bold 11px ${FONT_UI}`,
    '#9be8d8',
  );

  FISH_SPECIES.forEach((sp, idx) => {
    const col = idx % 4;
    const row = Math.floor(idx / 4);
    const cellW = 118;
    const cellH = 44;
    const gx = leftX + 16 + col * (cellW + 6);
    const gy = guideY + 34 + row * (cellH + 6);
    const unlocked = state.discovered.has(sp.id);

    drawRoundedRect(ctx, gx, gy, cellW, cellH, 7);
    ctx.fillStyle = unlocked ? 'rgba(32, 54, 86, 0.85)' : 'rgba(12, 16, 26, 0.72)';
    ctx.fill();
    ctx.strokeStyle = unlocked
      ? (sp.rarity === 'rare' ? PALETTE.rareGold : 'rgba(155, 232, 216, 0.45)')
      : 'rgba(100, 116, 139, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (unlocked) {
      drawProceduralFish(ctx, sp, gx + cellW / 2, gy + 18, 0.46, false, 0);
      drawCenteredText(ctx, sp.name, gx + cellW / 2, gy + 36, `bold 9px ${FONT_UI}`, PALETTE.cream, {
        maxWidth: cellW - 8,
      });
    } else {
      drawCenteredText(ctx, '???', gx + cellW / 2, gy + 17, `bold 12px ${FONT_UI}`, 'rgba(148, 163, 184, 0.45)');
      drawCenteredText(
        ctx,
        sp.nightOnly ? 'NIGHT + LIGHT' : sp.zone.toUpperCase(),
        gx + cellW / 2,
        gy + 34,
        `9px ${FONT_UI}`,
        'rgba(148, 163, 184, 0.55)',
      );
    }
  });

  // Vertical divider
  ctx.strokeStyle = 'rgba(230, 184, 92, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(626, 108);
  ctx.lineTo(626, 622);
  ctx.stroke();

  // Right Panel: Gear Shop
  drawCenteredText(ctx, 'HARBOR OUTFITTER · GEAR UPGRADES', 910, 118, `bold 19px ${FONT_UI}`, PALETTE.cream);

  // Available Coins Pill
  drawRoundedRect(ctx, 790, 134, 240, 30, 15);
  ctx.fillStyle = 'rgba(20, 12, 8, 0.85)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.rareGold;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  drawCenteredText(ctx, `AVAILABLE COINS: ${state.coins}g`, 910, 149, `bold 13px ${FONT_UI}`, PALETTE.rareGold);

  const rects = getShopButtonRects();
  for (const item of rects.upgradeCards) {
    const def = UPGRADE_DEFS[item.key];
    const lvl = state.upgrades[item.key];
    const isMax = lvl >= def.maxLevel;
    const cost = isMax ? 0 : def.costs[lvl];
    const canAfford = !isMax && state.coins >= cost;
    const hovered = hoverId === `buy_${item.key}`;

    const c = item.card;
    drawRoundedRect(ctx, c.x, c.y, c.w, c.h, 12);
    ctx.fillStyle = 'rgba(22, 13, 8, 0.82)';
    ctx.fill();
    ctx.strokeStyle = canAfford && hovered ? PALETTE.rareGold : 'rgba(230, 184, 92, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    drawCenteredText(ctx, `[${def.hotkey}] ${def.name.toUpperCase()}`, c.x + c.w / 2, c.y + 22, `bold 13px ${FONT_UI}`, PALETTE.brass);
    drawCenteredText(
      ctx,
      `LV ${lvl}/${def.maxLevel} · ${def.titles[lvl - 1]}`,
      c.x + c.w / 2,
      c.y + 44,
      `bold 12px ${FONT_UI}`,
      PALETTE.cream,
    );

    // Level pips centered
    for (let p = 0; p < def.maxLevel; p++) {
      const px = c.x + c.w / 2 - 27 + p * 18;
      const py = c.y + 66;
      ctx.fillStyle = p < lvl ? PALETTE.rareGold : 'rgba(255, 255, 255, 0.16)';
      ctx.beginPath();
      ctx.arc(px, py, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    drawCenteredText(ctx, def.describe(lvl), c.x + c.w / 2, c.y + 92, `12px ${FONT_UI}`, '#9be8d8');

    // Price / Buy button
    const b = item.buyBtn;
    drawWoodPanel(ctx, b.x, b.y, b.w, b.h, {
      radius: 8,
      fillTop: isMax ? '#243a2e' : canAfford ? (hovered ? '#7b4d24' : '#5e391b') : '#292220',
      fillBottom: isMax ? '#15241c' : canAfford ? '#3b2210' : '#1b1614',
      border: isMax ? '#4cd97b' : canAfford ? PALETTE.rareGold : 'rgba(148, 163, 184, 0.3)',
      shadow: false,
    });
    const btnText = isMax ? 'MAX LEVEL' : canAfford ? `UPGRADE · ${cost}g` : `NEED ${cost}g`;
    drawCenteredText(
      ctx,
      btnText,
      b.x + b.w / 2,
      b.y + b.h / 2,
      `bold 12px ${FONT_UI}`,
      isMax ? '#9be8d8' : canAfford ? '#ffffff' : 'rgba(212, 190, 152, 0.55)',
    );
  }

  // Bottom Next Evening / Fresh Run buttons
  const nextBtn = rects.nextDayBtn;
  drawWoodPanel(ctx, nextBtn.x, nextBtn.y, nextBtn.w, nextBtn.h, {
    radius: 10,
    fillTop: hoverId === 'nextDay' ? '#7a4d24' : '#5d3819',
    fillBottom: '#39210e',
    border: PALETTE.rareGold,
  });
  drawCenteredText(
    ctx,
    `NEXT EVENING (DAY ${state.dayNumber + 1})`,
    nextBtn.x + nextBtn.w / 2,
    nextBtn.y + nextBtn.h / 2,
    `bold 14px ${FONT_UI}`,
    '#ffffff',
  );

  const resetBtn = rects.freshRunBtn;
  drawWoodPanel(ctx, resetBtn.x, resetBtn.y, resetBtn.w, resetBtn.h, {
    radius: 10,
    fillTop: hoverId === 'freshRun' ? '#5e2e27' : '#40221c',
    fillBottom: '#26130f',
    border: PALETTE.brassSoft,
  });
  drawCenteredText(
    ctx,
    'NEW RUN (R)',
    resetBtn.x + resetBtn.w / 2,
    resetBtn.y + resetBtn.h / 2,
    `bold 13px ${FONT_UI}`,
    PALETTE.cream,
  );

  ctx.restore();
}
