// Keyboard and pointer input, translated into game actions. The loop takes
// each press once, so a press between two frames is never lost or doubled.
// Keys 1-5 play a hand card, D discards the selected card, E ends the turn,
// R restarts after a run ends, L leaves a shop or rest site.
import { CARDS } from './cards.js';
import { buyShopCard, discardCard, endTurn, playCard, takeReward } from './combat.js';
import { enterNode } from './run.js';

export function attachInput(canvas, run, hooks) {
  const state = { hoverCard: -1, hoverNode: null };

  function handRect(index) {
    const c = run.combat;
    if (!c) return null;
    const n = c.hand.length;
    const cw = 150;
    const gap = 12;
    const total = n * cw + (n - 1) * gap;
    const x0 = (1280 - total) / 2 + index * (cw + gap);
    return { x: x0, y: 566, w: cw, h: 132 };
  }

  function pickHandCard(px, py) {
    const c = run.combat;
    if (!c) return -1;
    for (let i = 0; i < c.hand.length; i += 1) {
      const r = handRect(i);
      if (px >= r.x && px <= r.x + r.w && py >= r.y - 14 && py <= r.y + r.h) return i;
    }
    return -1;
  }

  function pickMapNode(px, py) {
    if (run.screen !== 'map' || run.floor >= 10) return null;
    const next = run.floor + 1;
    const rowY = 150 + (next - 1) * 52;
    for (const node of run.map[next - 1]) {
      const x = 440 + node.col * 200;
      if (Math.hypot(px - x, py - rowY) <= 22) return node;
    }
    return null;
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * (1280 / rect.width),
      y: (event.clientY - rect.top) * (720 / rect.height),
    };
  }

  function takeOver() {
    hooks.onFirstInput();
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    takeOver();
    const key = event.code;
    if (run.screen === 'combat' && run.combat) {
      if (key >= 'Digit1' && key <= 'Digit5') {
        playCard(run, Number(key.slice(-1)) - 1);
      } else if (key === 'KeyD') {
        const target = run.combat.selected >= 0 ? run.combat.selected : 0;
        discardCard(run, target);
      } else if (key === 'KeyE') {
        endTurn(run);
      }
    } else if (run.screen === 'reward') {
      if (key >= 'Digit1' && key <= 'Digit3') takeReward(run, Number(key.slice(-1)) - 1);
    } else if (run.screen === 'shop') {
      if (key >= 'Digit1' && key <= 'Digit3') buyShopCard(run, Number(key.slice(-1)) - 1);
      else if (key === 'KeyL') run.screen = 'map';
    } else if (run.screen === 'rest') {
      if (key === 'Digit1' && !run.rest.healed) {
        run.rest.healed = true;
        run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      } else if (key === 'Digit2' && !run.rest.upgraded) {
        run.rest.upgraded = true;
        const idx = run.deck.findIndex((c) => c.id === 'strike');
        if (idx >= 0) run.deck.splice(idx, 1);
      } else if (key === 'KeyL') run.screen = 'map';
    } else if ((run.screen === 'win' || run.screen === 'lose') && key === 'KeyR') {
      hooks.onRestart();
    }
  });

  canvas.addEventListener('mousemove', (event) => {
    const p = canvasPoint(event);
    if (run.screen === 'combat' && run.combat) {
      run.combat.hover = pickHandCard(p.x, p.y);
    }
  });

  canvas.addEventListener('click', (event) => {
    takeOver();
    const p = canvasPoint(event);
    if (run.screen === 'combat' && run.combat) {
      const card = pickHandCard(p.x, p.y);
      if (card >= 0) { playCard(run, card); return; }
      if (p.x >= 1120 && p.x <= 1260 && p.y >= 404 && p.y <= 446) endTurn(run);
    } else if (run.screen === 'map') {
      const node = pickMapNode(p.x, p.y);
      if (node) enterNode(run, node.floor, node.col);
    } else if (run.screen === 'reward') {
      const cw = 190;
      const gap = 30;
      const total = 3 * cw + 2 * gap;
      let x = (1280 - total) / 2;
      for (let i = 0; i < 3; i += 1) {
        if (p.x >= x && p.x <= x + cw && p.y >= 200 && p.y <= 450) { takeReward(run, i); return; }
        x += cw + gap;
      }
    } else if (run.screen === 'shop') {
      const cw = 190;
      const gap = 30;
      const total = 3 * cw + 2 * gap;
      let x = (1280 - total) / 2;
      for (let i = 0; i < 3; i += 1) {
        if (p.x >= x && p.x <= x + cw && p.y >= 190 && p.y <= 440) { buyShopCard(run, i); return; }
        x += cw + gap;
      }
    }
  });

  canvas.addEventListener('contextmenu', (event) => {
    event.preventDefault();
    takeOver();
    if (run.screen === 'combat' && run.combat) {
      const p = canvasPoint(event);
      const card = pickHandCard(p.x, p.y);
      if (card >= 0) discardCard(run, card);
    }
  });

  return state;
}
