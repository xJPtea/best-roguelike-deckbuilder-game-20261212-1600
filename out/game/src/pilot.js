// The autopilot that plays the game on its own (attract mode, from the
// moment the page opens) and the staged scenes behind ?shot=cover|map|
// reward|boss. The staged scenes are real game states — real piles, real
// numbers — built to the brief's exact values, rendered by the same code
// that draws a live game.
import { CARDS, makeCard } from './cards.js';
import { enterNode, startCombat, startRun } from './run.js';
import { discardCard, endTurn, playCard, takeReward } from './combat.js';

/** One autopilot beat: play the best affordable card, sometimes discard, else end the turn. */
export function autopilotBeat(run) {
  if (run.screen === 'combat') {
    const c = run.combat;
    if (!c || c.over) return;
    // Play the strongest affordable attack, else the cheapest useful card.
    let best = -1;
    let bestScore = -1;
    c.hand.forEach((inst, i) => {
      const def = CARDS[inst.id];
      if (def.cost > c.energy) return;
      const score = (def.dmg || 0) * 2 + (def.block || 0) + (def.draw || 0) * 3 + (def.energy || 0) * 4;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    if (best >= 0 && run.rng() < 0.9) {
      playCard(run, best);
      return;
    }
    // Once in a while, discard the weakest card on purpose: it feeds the
    // boss, which is the point of the game, and shows the steal in action.
    if (c.hand.length > 2 && run.rng() < 0.35) {
      let weak = 0;
      c.hand.forEach((inst, i) => {
        if ((CARDS[inst.id].dmg || 0) < (CARDS[c.hand[weak].id].dmg || 0)) weak = i;
      });
      discardCard(run, weak);
      return;
    }
    endTurn(run);
    return;
  }
  if (run.screen === 'reward') {
    takeReward(run, Math.floor(run.rng() * run.reward.length));
    return;
  }
  if (run.screen === 'map') {
    const next = run.floor + 1;
    if (next > 10) return;
    const cols = run.map[next - 1].map((n) => n.col);
    enterNode(run, next, cols[Math.floor(cols.length / 2)]);
    return;
  }
  if (run.screen === 'shop' || run.screen === 'rest') {
    run.screen = 'map';
    return;
  }
  if (run.screen === 'win' || run.screen === 'lose') {
    // A fresh run, same page, new seed: the attract loop never stops.
    const outcomes = globalThis.__runOutcomes || (globalThis.__runOutcomes = { won: 0, lost: 0 });
    if (run.screen === 'win') outcomes.won += 1;
    else outcomes.lost += 1;
    const fresh = startRun(run.seed + 1);
    Object.assign(run, fresh);
  }
}

/** Build a hand/draw/discard/exhaust split with exact pile sizes. */
function dealPiles(run, handIds, drawIds, discardIds, exhaustIds) {
  const c = run.combat;
  c.hand = handIds.map((id) => makeCard(id));
  c.drawPile = drawIds.map((id) => makeCard(id));
  c.discardPile = discardIds.map((id) => makeCard(id));
  c.exhaustPile = exhaustIds.map((id) => makeCard(id));
}

/**
 * Stage the cover: floor 4, mid-fight against the Gutter Warden, with the
 * brief's exact HUD numbers — HP 43/70, energy 2/3, block 8, deck 14,
 * discard 6, exhaust 1, foe 61/90, intent ATK 12, gold 137.
 */
export function stageCover(run) {
  run.floor = 4;
  run.col = 1;
  run.hp = 43;
  run.gold = 137;
  run.stolen = { strike: 2, ember: 1, guard: 1 };
  run.stolenOrder = ['strike', 'ember', 'guard'];
  run.discardCounts = { strike: 4, ember: 1, guard: 1 };
  startCombat(run, 'elite');
  const c = run.combat;
  c.foe.hp = 61;
  c.foe.maxHp = 90;
  c.foe.intentIndex = 0; // first intent: ATK 12
  c.energy = 2;
  c.block = 8;
  c.turn = 3;
  dealPiles(
    run,
    ['strike', 'guard', 'inkbolt', 'riposte', 'siphon'],
    ['strike', 'strike', 'guard', 'guard', 'ember', 'flare', 'strike', 'guard', 'ember', 'inkbolt', 'riposte', 'siphon', 'tome', 'ward'],
    ['strike', 'strike', 'guard', 'ember', 'flare', 'guard'],
    ['echo'],
  );
  c.log = [
    'Turn 3: Strike hit Gutter Warden for 6.',
    'Gutter Warden blocked 5 with Gutter Hide.',
    'Guard gained 8 Block.',
    'You discarded Strike. The Archivist kept it.',
  ];
}

/** Stage the map screen at floor 4, mid-run. */
export function stageMap(run) {
  run.floor = 4;
  run.col = 1;
  run.hp = 52;
  run.gold = 96;
  run.stolen = { strike: 1 };
  run.stolenOrder = ['strike'];
  run.discardCounts = { strike: 2 };
  run.screen = 'map';
}

/** Stage the reward screen after a floor-6 win. */
export function stageReward(run) {
  run.floor = 6;
  run.col = 0;
  run.hp = 58;
  run.gold = 121;
  run.stolen = { strike: 2, guard: 1 };
  run.stolenOrder = ['strike', 'guard'];
  run.discardCounts = { strike: 3, guard: 1 };
  run.reward = ['gilded', 'aegis', 'echo'];
  run.stats.combatsWon = 5;
  run.stats.damageDealt = 214;
  run.screen = 'reward';
}

/** Stage the final boss: floor 10, the Archivist with a fat stolen hand. */
export function stageBoss(run) {
  run.floor = 10;
  run.col = 1;
  run.hp = 61;
  run.gold = 214;
  run.stolen = { strike: 4, inkbolt: 2, tome: 1, flare: 2 };
  run.stolenOrder = ['strike', 'inkbolt', 'tome', 'flare'];
  run.discardCounts = { strike: 4, inkbolt: 2, tome: 1, flare: 2 };
  startCombat(run, 'boss');
  const c = run.combat;
  c.foe.hp = 88;
  c.foe.maxHp = 130;
  c.foe.intentIndex = 0; // stolen-hand intent
  c.energy = 3;
  c.block = 5;
  c.turn = 5;
  dealPiles(
    run,
    ['strike', 'ward', 'leech', 'echo', 'borrowed'],
    ['guard', 'strike', 'ember', 'flare', 'guard', 'strike', 'riposte', 'siphon', 'inkbolt', 'guard'],
    ['strike', 'guard', 'ember', 'strike', 'flare', 'guard', 'strike', 'ward'],
    ['inkbolt', 'echo'],
  );
  c.log = [
    'Turn 5: Leech Note hit THE ARCHIVIST for 8.',
    'THE ARCHIVIST plays 9 stolen cards for 61 damage!',
    'Block absorbed 12 of the stolen storm.',
    'You discarded Ink Bolt. The Archivist kept it.',
  ];
}

export function stageShot(name, run) {
  if (name === 'cover') stageCover(run);
  else if (name === 'map') stageMap(run);
  else if (name === 'reward') stageReward(run);
  else if (name === 'boss') stageBoss(run);
  else stageCover(run);
}
