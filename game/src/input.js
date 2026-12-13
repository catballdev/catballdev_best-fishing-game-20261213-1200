// Unified keyboard and mouse input handler mapped to virtual 1280x720 coordinates.

import { VIRTUAL_HEIGHT, VIRTUAL_WIDTH } from './config.js';
import { getHudButtonRects } from './hud.js';
import { getShopButtonRects } from './shop.js';

function pointInRect(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function attachInput(canvas, handlers) {
  let pointerHeld = false;
  let spaceHeld = false;
  let hoverId = null;

  function toVirtualCoords(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return { x: 0, y: 0 };
    return {
      x: ((clientX - rect.left) / rect.width) * VIRTUAL_WIDTH,
      y: ((clientY - rect.top) / rect.height) * VIRTUAL_HEIGHT,
    };
  }

  function findInteractiveHit(vx, vy, mode) {
    const hudRects = getHudButtonRects();
    for (const key of ['packUp', 'pause', 'mute', 'restart']) {
      if (pointInRect(vx, vy, hudRects[key])) return key;
    }
    if ((mode === 'rare_card' || mode === 'catch_banner') && pointInRect(vx, vy, hudRects.cardContinue)) {
      return 'cardContinue';
    }
    if (mode === 'shop') {
      const shopRects = getShopButtonRects();
      for (const item of shopRects.upgradeCards) {
        if (pointInRect(vx, vy, item.buyBtn)) return `buy_${item.key}`;
      }
      if (pointInRect(vx, vy, shopRects.nextDayBtn)) return 'nextDay';
      if (pointInRect(vx, vy, shopRects.freshRunBtn)) return 'freshRun';
    }
    return null;
  }

  function notifyHoldChange() {
    handlers.onHoldChange(pointerHeld || spaceHeld);
  }

  function onPointerMove(ev) {
    const pt = toVirtualCoords(ev.clientX, ev.clientY);
    hoverId = findInteractiveHit(pt.x, pt.y, handlers.getMode());
    canvas.style.cursor = hoverId ? 'pointer' : 'default';
  }

  function onPointerDown(ev) {
    if (ev.button !== 0) return;
    handlers.onFirstGesture();
    const pt = toVirtualCoords(ev.clientX, ev.clientY);
    const hit = findInteractiveHit(pt.x, pt.y, handlers.getMode());
    if (hit) {
      handlers.onButtonClick(hit);
      return;
    }
    pointerHeld = true;
    notifyHoldChange();
    handlers.onPrimaryDown();
  }

  function onPointerUp(ev) {
    if (ev.button !== 0) return;
    if (pointerHeld) {
      pointerHeld = false;
      notifyHoldChange();
      handlers.onPrimaryUp();
    }
  }

  function onKeyDown(ev) {
    handlers.onFirstGesture();
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (ev.repeat) return;
      spaceHeld = true;
      notifyHoldChange();
      handlers.onPrimaryDown();
      return;
    }
    if (ev.repeat) return;
    const key = ev.key.toLowerCase();
    if (key === 'p') handlers.onButtonClick('pause');
    else if (key === 'm') handlers.onButtonClick('mute');
    else if (key === 'r') handlers.onButtonClick('restart');
    else if (key === 'e') handlers.onButtonClick('packUp');
    else if (key === 'enter') handlers.onConfirmKey();
    else if (key === '1') handlers.onButtonClick('buy_rod');
    else if (key === '2') handlers.onButtonClick('buy_line');
    else if (key === '3') handlers.onButtonClick('buy_bait');
    else if (key === '4') handlers.onButtonClick('buy_lantern');
  }

  function onKeyUp(ev) {
    if (ev.code === 'Space') {
      ev.preventDefault();
      if (spaceHeld) {
        spaceHeld = false;
        notifyHoldChange();
        handlers.onPrimaryUp();
      }
    }
  }

  function onBlur() {
    pointerHeld = false;
    spaceHeld = false;
    notifyHoldChange();
  }

  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', onBlur);

  return {
    getHoverId: () => hoverId,
    isHeld: () => pointerHeld || spaceHeld,
    destroy: () => {
      canvas.removeEventListener('pointermove', onPointerMove);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    },
  };
}
