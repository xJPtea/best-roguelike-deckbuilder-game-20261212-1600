// Every pixel the game draws: the top bar, the enemy, the stolen-hand panel,
// the hand of cards, the map, the reward, the shop, the rest site, and the
// win and loss screens. One canvas, one font stack, no images.
import { CARDS, cardDef } from './cards.js';
import { MAX_FLOOR, RELICS, archivistLine, mostDiscarded, stolenTotal } from './run.js';
import { currentIntent } from './foes.js';

export const VIEW = { width: 1280, height: 720 };

const INK = '#f2ead8';
const DIM = '#b8ac93';
const PANEL = '#241d33';
const PANEL_EDGE = '#4a3f63';
const GOLD = '#ffd166';
const RED = '#e05d5d';
const BLUE = '#7fb3ff';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, align = 'left', bold = false) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? 'bold ' : ''}${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

function bar(ctx, x, y, w, h, frac, fill, back) {
  ctx.fillStyle = back;
  rr(ctx, x, y, w, h, 4);
  ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = fill;
    rr(ctx, x, y, Math.max(6, w * Math.min(1, frac)), h, 4);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(0,0,0,0.5)';
  ctx.lineWidth = 1;
  rr(ctx, x, y, w, h, 4);
  ctx.stroke();
}

/** Intent text for the badge over the enemy. */
function intentText(run, foe) {
  const intent = currentIntent(foe);
  if (intent.kind === 'atk') return `ATK ${intent.dmg + foe.buff}`;
  if (intent.kind === 'block') return `BLOCK ${intent.block}`;
  if (intent.kind === 'buff') return `SHARPEN +${intent.dmg}`;
  if (intent.kind === 'stolen') {
    const total = stolenTotal(run);
    return total === 0 ? 'STEAL: NOTHING' : `PLAYS ${total} STOLEN`;
  }
  return '';
}

function drawCardFace(ctx, def, x, y, w, h, opts = {}) {
  const afford = opts.afford !== false;
  ctx.save();
  ctx.fillStyle = opts.dim ? '#2a2438' : '#efe6cf';
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.strokeStyle = def.kind === 'attack' ? '#a33' : '#356';
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 10);
  ctx.stroke();
  // Cost orb.
  ctx.fillStyle = afford ? '#2b6cb0' : '#777';
  ctx.beginPath();
  ctx.arc(x + 20, y + 20, 15, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, String(def.cost), x + 20, y + 26, 18, '#fff', 'center', true);
  // Name and kind: name on the top line, kind tucked at the card's foot
  // so long names never collide with it.
  text(ctx, def.name, x + 42, y + 27, 15, '#1c1626', 'left', true);
  // Big number: damage or block.
  const big = def.dmg ? `DMG ${def.dmg}` : def.block ? `BLOCK ${def.block}` : def.draw ? `DRAW ${def.draw}` : def.energy ? `+${def.energy} ENERGY` : def.heal ? `HEAL ${def.heal}` : '';
  if (big) text(ctx, big, x + w / 2, y + 62, 20, def.dmg ? '#a33' : '#356', 'center', true);
  // Rules text, wrapped to two lines.
  ctx.fillStyle = '#3a3247';
  ctx.font = '13px Georgia, serif';
  ctx.textAlign = 'left';
  const words = def.text.split(' ');
  let line = '';
  let ly = y + 88;
  for (const word of words) {
    if (ctx.measureText(line + word).width > w - 20 && line) {
      ctx.fillText(line.trim(), x + 10, ly);
      ly += 16;
      line = '';
    }
    line += word + ' ';
  }
  if (line.trim()) ctx.fillText(line.trim(), x + 10, ly);
  text(ctx, def.kind.toUpperCase(), x + 10, y + h - 8, 10, '#6a5f7a', 'left', true);
  if (opts.selected) {
    ctx.strokeStyle = GOLD;
    ctx.lineWidth = 3;
    rr(ctx, x - 2, y - 2, w + 4, h + 4, 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTopBar(ctx, run) {
  ctx.fillStyle = '#1b1428';
  ctx.fillRect(0, 0, 1280, 54);
  ctx.fillStyle = GOLD;
  ctx.fillRect(0, 54, 1280, 2);
  text(ctx, 'EVERY CARD YOU DISCARD, THE BOSS DRAWS', 16, 34, 20, GOLD, 'left', true);
  text(ctx, `FLOOR ${run.floor}/10`, 640, 34, 17, INK, 'center', true);
  text(ctx, `GOLD ${run.gold}`, 880, 34, 17, GOLD, 'center', true);
  const relicNames = run.relics.map((id) => RELICS[id].name).join('  ·  ');
  text(ctx, relicNames, 1264, 34, 14, DIM, 'right');
}

function drawEnemy(ctx, run) {
  const c = run.combat;
  const foe = c.foe;
  const cx = 360;
  const cy = 210;
  // Body: a big robed figure drawn from circles and a cloak.
  ctx.save();
  ctx.fillStyle = foe.color;
  ctx.globalAlpha = 0.25;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(cx - 78, cy + 95);
  ctx.quadraticCurveTo(cx - 88, cy - 40, cx, cy - 78);
  ctx.quadraticCurveTo(cx + 88, cy - 40, cx + 78, cy + 95);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(cx - 26, cy - 22, 11, 0, Math.PI * 2);
  ctx.arc(cx + 26, cy - 22, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(foe.glyph, cx, cy + 62);
  ctx.restore();
  if (foe.elite) text(ctx, 'ELITE', cx, cy + 116, 14, GOLD, 'center', true);
  if (foe.boss) text(ctx, 'FINAL BOSS', cx, cy + 116, 14, GOLD, 'center', true);
  text(ctx, foe.name, cx, cy + 138, 24, INK, 'center', true);
  bar(ctx, cx - 130, cy + 152, 260, 18, foe.hp / foe.maxHp, RED, '#3a1620');
  text(ctx, `HP ${foe.hp}/${foe.maxHp}`, cx, cy + 184, 16, INK, 'center', true);
  if (foe.block > 0) text(ctx, `BLOCK ${foe.block}`, cx, cy + 206, 15, BLUE, 'center', true);
  // Intent badge, tucked just under the top bar so it never covers the foe.
  const label = intentText(run, foe);
  ctx.fillStyle = '#3a1620';
  rr(ctx, cx - 105, 66, 210, 30, 8);
  ctx.fill();
  ctx.strokeStyle = RED;
  ctx.lineWidth = 2;
  rr(ctx, cx - 105, 66, 210, 30, 8);
  ctx.stroke();
  text(ctx, `INTENT: ${label}`, cx, 87, 15, '#ffb3b3', 'center', true);
}

function drawStolenPanel(ctx, run) {
  const x = 760;
  const y = 70;
  const w = 460;
  const h = 300;
  ctx.fillStyle = PANEL;
  rr(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12);
  ctx.stroke();
  text(ctx, "BOSS'S STOLEN HAND", x + 20, y + 32, 18, GOLD, 'left', true);
  text(ctx, `${stolenTotal(run)} cards`, x + w - 20, y + 32, 14, DIM, 'right');
  if (run.stolenOrder.length === 0) {
    text(ctx, 'Nothing stolen yet. Discard a card', x + 20, y + 70, 15, DIM);
    text(ctx, 'and the Archivist keeps a copy.', x + 20, y + 92, 15, DIM);
  } else {
    let ly = y + 66;
    for (const id of run.stolenOrder) {
      const def = CARDS[id];
      const count = run.stolen[id];
      text(ctx, `${def.name}  x${count}`, x + 20, ly, 16, INK);
      const dmg = def.dmg || 0;
      text(ctx, dmg ? `DMG ${dmg} each` : 'skill - no damage', x + w - 20, ly, 14, dmg ? RED : DIM, 'right');
      ly += 26;
    }
  }
  // The Archivist remembers.
  ctx.fillStyle = '#1b1428';
  rr(ctx, x + 12, y + h - 84, w - 24, 70, 8);
  ctx.fill();
  text(ctx, 'THE ARCHIVIST REMEMBERS:', x + 24, y + h - 58, 12, GOLD, 'left', true);
  const line = archivistLine(run);
  ctx.fillStyle = INK;
  ctx.font = 'italic 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(`"${line}"`, x + 24, y + h - 34);
}

function drawPlayerStrip(ctx, run) {
  const c = run.combat;
  const y = 392;
  ctx.fillStyle = '#1b1428';
  ctx.fillRect(0, y, 1280, 66);
  text(ctx, 'YOU - THE SCRIBE', 16, y + 24, 16, INK, 'left', true);
  bar(ctx, 16, y + 32, 220, 16, run.hp / run.maxHp, '#c0392b', '#3a1620');
  text(ctx, `HP ${run.hp}/${run.maxHp}`, 246, y + 45, 15, INK);
  text(ctx, 'ENERGY', 330, y + 24, 13, DIM);
  for (let i = 0; i < 3; i += 1) {
    ctx.fillStyle = i < c.energy ? '#2b6cb0' : '#3a3348';
    ctx.beginPath();
    ctx.arc(348 + i * 30, y + 40, 11, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, '*', 348 + i * 30, y + 45, 12, '#fff', 'center');
  }
  text(ctx, `${c.energy}/3`, 448, y + 45, 15, INK);
  text(ctx, `BLOCK ${c.block}`, 520, y + 45, 16, BLUE, 'left', true);
  text(ctx, `DECK ${c.drawPile.length}`, 660, y + 45, 15, INK);
  text(ctx, `DISCARD ${c.discardPile.length}`, 770, y + 45, 15, INK);
  text(ctx, `EXHAUST ${c.exhaustPile.length}`, 900, y + 45, 15, INK);
  text(ctx, `TURN ${c.turn}`, 1040, y + 45, 15, DIM);
  ctx.fillStyle = '#a33';
  rr(ctx, 1120, y + 12, 140, 42, 8);
  ctx.fill();
  text(ctx, 'END TURN [E]', 1190, y + 40, 16, '#fff', 'center', true);
}

function drawLog(ctx, run) {
  const c = run.combat;
  const x = 16;
  const y = 478;
  text(ctx, 'BATTLE LOG', x, y, 13, DIM, 'left', true);
  const lines = c.log.slice(-4);
  lines.forEach((line, i) => {
    text(ctx, line, x, y + 22 + i * 18, 14, i === lines.length - 1 ? INK : DIM);
  });
}

function drawHand(ctx, run) {
  const c = run.combat;
  const n = c.hand.length;
  const cw = 150;
  const ch = 132;
  const gap = 12;
  const total = n * cw + (n - 1) * gap;
  let x = (1280 - total) / 2;
  const y = 566;
  c.hand.forEach((inst, i) => {
    const def = cardDef(inst);
    const afford = def.cost <= c.energy;
    const lift = c.hover === i || c.selected === i ? -14 : 0;
    drawCardFace(ctx, def, x, y + lift, cw, ch, { afford, selected: c.selected === i });
    x += cw + gap;
  });
  text(ctx, 'Click a card to play it - Right-click (or press D) to DISCARD it: the boss keeps a copy  -  Keys 1-5 play, E ends turn', 640, 712, 13, DIM, 'center');
}

function drawCombat(ctx, run) {
  drawEnemy(ctx, run);
  drawStolenPanel(ctx, run);
  drawPlayerStrip(ctx, run);
  drawLog(ctx, run);
  drawHand(ctx, run);
  const now = Date.now();
  const c = run.combat;
  c.floats = c.floats.filter((f) => now - f.born < 1200);
  for (const f of c.floats) {
    const age = (now - f.born) / 1200;
    ctx.globalAlpha = 1 - age;
    text(ctx, f.text, f.x, f.y - age * 40, 26, f.color || '#ffd166', 'center', true);
    ctx.globalAlpha = 1;
  }
}

function drawMap(ctx, run) {
  text(ctx, 'THE ROAD AHEAD - CHOOSE YOUR NEXT ROOM', 640, 96, 22, GOLD, 'center', true);
  text(ctx, 'Every floor ends the run one step closer to the Archivist. Click a glowing room on the next floor.', 640, 124, 15, DIM, 'center');
  const rowY = (floor) => 150 + (floor - 1) * 52;
  const colX = (col) => 440 + col * 200;
  ctx.strokeStyle = '#4a3f63';
  ctx.lineWidth = 2;
  for (let f = 1; f < MAX_FLOOR; f += 1) {
    for (const a of run.map[f - 1]) {
      for (const b of run.map[f]) {
        if (Math.abs(a.col - b.col) <= 1) {
          ctx.beginPath();
          ctx.moveTo(colX(a.col), rowY(f) + 14);
          ctx.lineTo(colX(b.col), rowY(f + 1) - 14);
          ctx.stroke();
        }
      }
    }
  }
  for (let f = 1; f <= MAX_FLOOR; f += 1) {
    for (const node of run.map[f - 1]) {
      const x = colX(node.col);
      const y = rowY(f);
      const done = f < run.floor;
      const here = f === run.floor && node.col === run.col;
      const next = f === run.floor + 1;
      ctx.fillStyle = here ? GOLD : next ? '#2b6cb0' : done ? '#3a3348' : PANEL;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = here ? '#fff' : PANEL_EDGE;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 16, 0, Math.PI * 2);
      ctx.stroke();
      text(ctx, node.label[0], x, y + 5, 14, here ? '#1c1626' : INK, 'center', true);
      text(ctx, `${node.label}`, x + 26, y + 5, 13, done ? DIM : INK);
      if (here) text(ctx, '< YOU', x - 30, y + 5, 13, GOLD, 'right', true);
    }
  }
  text(ctx, `Floor ${run.floor}/10 - HP ${run.hp}/${run.maxHp} - Gold ${run.gold} - Deck ${run.deck.length} cards - Stolen by boss: ${stolenTotal(run)}`, 640, 690, 15, INK, 'center');
}

function drawReward(ctx, run) {
  text(ctx, 'VICTORY - CHOOSE 1 CARD', 640, 110, 26, GOLD, 'center', true);
  text(ctx, `Floor ${run.floor} cleared. The card you take shapes the rest of the run.`, 640, 142, 15, DIM, 'center');
  const cw = 190;
  const ch = 250;
  const gap = 30;
  const total = 3 * cw + 2 * gap;
  let x = (1280 - total) / 2;
  const y = 200;
  run.reward.forEach((id, i) => {
    drawCardFace(ctx, CARDS[id], x, y, cw, ch, { afford: true });
    text(ctx, `[${i + 1}]`, x + cw / 2, y + ch + 26, 14, DIM, 'center');
    x += cw + gap;
  });
  text(ctx, `Deck: ${run.deck.length} cards - The Archivist already holds ${stolenTotal(run)} stolen cards.`, 640, 540, 15, INK, 'center');
}

function drawShop(ctx, run) {
  text(ctx, 'THE QUIET STALL - SHOP', 640, 110, 26, GOLD, 'center', true);
  text(ctx, `Gold: ${run.gold}`, 640, 142, 17, GOLD, 'center');
  const cw = 190;
  const ch = 250;
  const gap = 30;
  const total = 3 * cw + 2 * gap;
  let x = (1280 - total) / 2;
  const y = 190;
  run.shop.cards.forEach((offer, i) => {
    const bought = run.shop.bought.includes(i);
    drawCardFace(ctx, CARDS[offer.id], x, y, cw, ch, { afford: !bought && run.gold >= offer.price, dim: bought });
    text(ctx, bought ? 'SOLD' : `${offer.price} gold  [${i + 1}]`, x + cw / 2, y + ch + 26, 15, bought ? DIM : GOLD, 'center', true);
    x += cw + gap;
  });
  text(ctx, `Remove a card from your deck - ${run.shop.removePrice} gold  [R]`, 640, 520, 16, INK, 'center');
  text(ctx, 'Press L to leave for the map.', 640, 552, 15, DIM, 'center');
}

function drawRest(ctx, run) {
  text(ctx, 'A QUIET CORNER - REST', 640, 150, 26, GOLD, 'center', true);
  text(ctx, `HP ${run.hp}/${run.maxHp} - The Archivist waits on floor 10.`, 640, 186, 16, DIM, 'center');
  ctx.fillStyle = '#2b6cb0';
  rr(ctx, 440, 260, 400, 70, 10);
  ctx.fill();
  text(ctx, 'REST - Heal 30% of max HP  [1]', 640, 304, 18, '#fff', 'center', true);
  ctx.fillStyle = '#356';
  rr(ctx, 440, 350, 400, 70, 10);
  ctx.fill();
  text(ctx, 'STUDY - Remove one Strike from deck  [2]', 640, 394, 18, '#fff', 'center', true);
  text(ctx, 'Press L to leave for the map.', 640, 470, 15, DIM, 'center');
}

function drawEnd(ctx, run, won) {
  text(ctx, won ? 'THE ARCHIVE IS YOURS' : 'THE ARCHIVIST KEEPS YOUR CARDS', 640, 200, 30, won ? GOLD : RED, 'center', true);
  text(ctx, won
    ? 'You beat the boss with the very cards it stole from you.'
    : 'Your run ends here - but every discarded card stays in the archive.', 640, 244, 17, INK, 'center');
  const s = run.stats;
  const lines = [
    `Combats won: ${s.combatsWon}   -   Cards played: ${s.cardsPlayed}`,
    `Damage dealt: ${s.damageDealt}   -   Cards discarded: ${s.discarded}`,
    `Gold earned: ${s.goldEarned}   -   Cards stolen by the boss: ${stolenTotal(run)}`,
    `Floors reached: ${run.floor}/10   -   Deck size: ${run.deck.length}`,
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 320 + i * 30, 17, INK, 'center'));
  const most = mostDiscarded(run);
  if (most) text(ctx, `"${archivistLine(run)}" - THE ARCHIVIST`, 640, 470, 16, GOLD, 'center');
  text(ctx, 'Press R to start a new run.', 640, 530, 15, DIM, 'center');
}

export function render(ctx, run) {
  ctx.fillStyle = '#14101c';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawTopBar(ctx, run);
  if (run.screen === 'combat') drawCombat(ctx, run);
  else if (run.screen === 'map') drawMap(ctx, run);
  else if (run.screen === 'reward') drawReward(ctx, run);
  else if (run.screen === 'shop') drawShop(ctx, run);
  else if (run.screen === 'rest') drawRest(ctx, run);
  else if (run.screen === 'win') drawEnd(ctx, run, true);
  else if (run.screen === 'lose') drawEnd(ctx, run, false);
}
