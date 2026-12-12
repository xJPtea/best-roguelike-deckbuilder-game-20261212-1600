// Combat rules: playing a card, discarding one (and feeding it to the
// boss), ending the turn, and the enemy answering with its intent.
// Discarding is the game's central choice: a discarded card is gone from
// your hand, but the boss keeps a copy and plays it back later.
import { CARDS, cardDef, makeCard } from './cards.js';
import { currentIntent } from './foes.js';
import { ENERGY_MAX, drawCards, openReward, pushLog, stolenTotal } from './run.js';

/** The boss takes a copy of a discarded card into its stolen hand. */
export function stealCard(run, cardId) {
  if (!run.stolen[cardId]) { run.stolen[cardId] = 0; run.stolenOrder.push(cardId); }
  run.stolen[cardId] += 1;
  run.discardCounts[cardId] = (run.discardCounts[cardId] || 0) + 1;
  run.stats.discarded += 1;
}

/** Play the hand card at `index`. Returns true when the card was played. */
export function playCard(run, index) {
  const c = run.combat;
  if (!c || c.over) return false;
  const inst = c.hand[index];
  if (!inst) return false;
  const def = cardDef(inst);
  if (def.cost > c.energy) return false;
  c.energy -= def.cost;
  c.hand.splice(index, 1);
  if (def.dmg) {
    const hurt = dealDamage(run, def.dmg);
    c.floats.push({ x: 360, y: 150, text: `-${hurt}`, born: Date.now(), color: '#ffd166' });
    pushLog(run, `${def.name} hit ${c.foe.name} for ${hurt}.`);
  }
  if (def.block) {
    c.block += def.block;
    pushLog(run, `${def.name} gained ${def.block} Block.`);
  }
  if (def.draw) drawCards(run, def.draw);
  if (def.energy) { c.energy += def.energy; pushLog(run, `${def.name} gained ${def.energy} Energy.`); }
  if (def.heal) {
    run.hp = Math.min(run.maxHp, run.hp + def.heal);
    pushLog(run, `${def.name} healed ${def.heal} HP.`);
  }
  if (def.weaken) {
    c.foe.buff -= def.weaken;
    pushLog(run, `${def.name} weakened ${c.foe.name} by ${def.weaken}.`);
  }
  if (def.exhaust) c.exhaustPile.push(inst);
  else c.discardPile.push(inst);
  run.stats.cardsPlayed += 1;
  if (c.selected >= c.hand.length) c.selected = -1;
  return checkFoeDead(run);
}

/** Damage the foe, reduced by its block first. Returns damage dealt to HP. */
export function dealDamage(run, amount) {
  const foe = run.combat.foe;
  let left = amount;
  if (foe.block > 0) {
    const absorbed = Math.min(foe.block, left);
    foe.block -= absorbed;
    left -= absorbed;
  }
  foe.hp -= left;
  run.stats.damageDealt += left;
  return left;
}

/** Discard the hand card at `index`: the boss steals a copy of it. */
export function discardCard(run, index) {
  const c = run.combat;
  if (!c || c.over) return false;
  const inst = c.hand[index];
  if (!inst) return false;
  const def = cardDef(inst);
  c.hand.splice(index, 1);
  c.discardPile.push(inst);
  stealCard(run, def.id);
  pushLog(run, `You discarded ${def.name}. The Archivist kept it.`);
  if (run.relics.includes('page') && !c.pageDiscarded) {
    c.pageDiscarded = true;
    c.energy += 1;
    pushLog(run, 'Torn Page: +1 Energy for the first discard.');
  }
  if (c.selected >= c.hand.length) c.selected = -1;
  return true;
}

/** True when the foe just died; opens the reward or the win screen. */
export function checkFoeDead(run) {
  const c = run.combat;
  if (!c || c.foe.hp > 0) return false;
  c.over = true;
  const gold = 18 + Math.floor(run.rng() * 12) + run.floor * 2;
  run.gold += gold;
  run.stats.goldEarned += gold;
  run.stats.combatsWon += 1;
  pushLog(run, `${c.foe.name} falls. +${gold} gold.`);
  if (run.floor >= 10) {
    run.runWon = true;
    run.screen = 'win';
    return true;
  }
  openReward(run);
  return true;
}

/** End the player's turn: the enemy acts on its intent, then a new turn. */
export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  const foe = c.foe;
  const intent = currentIntent(foe);
  foe.intentIndex += 1;
  if (intent.kind === 'atk') {
    const raw = intent.dmg + foe.buff;
    const hit = Math.max(0, raw);
    let left = hit;
    if (c.block > 0) {
      const absorbed = Math.min(c.block, left);
      c.block -= absorbed;
      left -= absorbed;
      pushLog(run, `Block absorbed ${absorbed} of ${foe.name}'s attack.`);
    }
    run.hp -= left;
    if (left > 0) c.floats.push({ x: 130, y: 380, text: `-${left}`, born: Date.now(), color: '#e05d5d' });
    pushLog(run, `${foe.name} attacked for ${hit} (${left} through).`);
  } else if (intent.kind === 'block') {
    foe.block += intent.block;
    pushLog(run, `${foe.name} gained ${intent.block} Block.`);
  } else if (intent.kind === 'buff') {
    foe.buff += intent.dmg;
    pushLog(run, `${foe.name} sharpens its edge (+${intent.dmg} attack).`);
  } else if (intent.kind === 'stolen') {
    // The boss plays the stolen hand back: every stolen attack card hits.
    const total = stolenTotal(run);
    if (total === 0) {
      pushLog(run, `${foe.name} reaches for stolen cards — and finds none.`);
    } else {
      let dealt = 0;
      for (const id of run.stolenOrder) {
        const def = CARDS[id];
        dealt += (def.dmg || 0) * run.stolen[id];
      }
      let left = dealt;
      if (c.block > 0) {
        const absorbed = Math.min(c.block, left);
        c.block -= absorbed;
        left -= absorbed;
      }
      run.hp -= left;
      pushLog(run, `${foe.name} plays ${total} stolen cards for ${dealt} damage!`);
    }
  }
  if (run.hp <= 0) {
    run.hp = 0;
    c.over = true;
    run.runLost = true;
    run.screen = 'lose';
    return;
  }
  // New turn: discard the hand, reset energy and block, draw fresh.
  c.discardPile.push(...c.hand);
  c.hand = [];
  c.turn += 1;
  c.energy = ENERGY_MAX;
  c.block = 0;
  c.pageDiscarded = false;
  drawCards(run, 5 + (run.relics.includes('quill') ? 1 : 0));
  pushLog(run, `Turn ${c.turn}: drew ${c.hand.length} cards.`);
}

/** Take a reward card into the deck, then back to the map. */
export function takeReward(run, index) {
  const id = run.reward[index];
  if (!id) return;
  run.deck.push(makeCard(id));
  run.reward = null;
  run.screen = 'map';
}

/** Buy a shop card. Returns true on success. */
export function buyShopCard(run, index) {
  const offer = run.shop.cards[index];
  if (!offer || run.shop.bought.includes(index)) return false;
  if (run.gold < offer.price) return false;
  run.gold -= offer.price;
  run.deck.push(makeCard(offer.id));
  run.shop.bought.push(index);
  return true;
}
