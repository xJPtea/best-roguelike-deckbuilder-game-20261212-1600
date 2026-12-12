// The card catalogue: every card the game can deal, with its own numbers.
// A card is a plain definition; a card in a pile is an instance { uid, id }.
export const CARDS = {
  strike:   { id: 'strike',   name: 'Strike',       cost: 1, kind: 'attack', dmg: 6,  text: 'Deal 6 damage.' },
  guard:    { id: 'guard',    name: 'Guard',        cost: 1, kind: 'skill',  block: 5, text: 'Gain 5 Block.' },
  ember:    { id: 'ember',    name: 'Ember Flick',  cost: 0, kind: 'attack', dmg: 3,  text: 'Deal 3 damage.' },
  inkbolt:  { id: 'inkbolt',  name: 'Ink Bolt',     cost: 1, kind: 'attack', dmg: 9,  exhaust: true, text: 'Deal 9 damage. Exhaust.' },
  riposte:  { id: 'riposte',  name: 'Riposte',      cost: 1, kind: 'attack', dmg: 4,  block: 4, text: 'Deal 4 damage. Gain 4 Block.' },
  siphon:   { id: 'siphon',   name: 'Siphon Quill', cost: 1, kind: 'attack', dmg: 5,  draw: 1, text: 'Deal 5 damage. Draw 1 card.' },
  tome:     { id: 'tome',     name: 'Heavy Tome',   cost: 2, kind: 'attack', dmg: 12, text: 'Deal 12 damage.' },
  ward:     { id: 'ward',     name: 'Ward Sigil',   cost: 1, kind: 'skill',  block: 8, text: 'Gain 8 Block.' },
  flare:    { id: 'flare',    name: 'Flare Page',   cost: 1, kind: 'attack', dmg: 7,  text: 'Deal 7 damage.' },
  echo:     { id: 'echo',     name: 'Echo Draft',   cost: 0, kind: 'skill',  draw: 2, exhaust: true, text: 'Draw 2 cards. Exhaust.' },
  leech:    { id: 'leech',    name: 'Leech Note',   cost: 2, kind: 'attack', dmg: 8,  heal: 4, text: 'Deal 8 damage. Heal 4 HP.' },
  bind:     { id: 'bind',     name: 'Bind',         cost: 1, kind: 'attack', dmg: 3,  weaken: 3, text: 'Deal 3 damage. Weaken 3.' },
  gilded:   { id: 'gilded',   name: 'Gilded Edge',  cost: 2, kind: 'attack', dmg: 14, text: 'Deal 14 damage.' },
  aegis:    { id: 'aegis',    name: 'Aegis Leaf',   cost: 1, kind: 'skill',  block: 10, text: 'Gain 10 Block.' },
  borrowed: { id: 'borrowed', name: 'Borrowed Time', cost: 0, kind: 'skill', energy: 2, exhaust: true, text: 'Gain 2 Energy. Exhaust.' },
};

export const STARTER_DECK = [
  'strike', 'strike', 'strike', 'strike', 'strike',
  'guard', 'guard', 'guard', 'guard',
  'ember', 'ember', 'flare', 'riposte',
];

export const REWARD_POOL = [
  'inkbolt', 'siphon', 'tome', 'ward', 'flare', 'echo',
  'leech', 'bind', 'gilded', 'aegis', 'borrowed', 'riposte',
  'strike', 'guard', 'ember',
];

let nextUid = 1;

/** Make a fresh card instance for a pile. */
export function makeCard(cardId) {
  return { uid: nextUid, id: cardId };
}

/** Look a card instance up in the catalogue. */
export function cardDef(inst) {
  return CARDS[inst.id];
}

/** Damage a card would deal when the boss plays it back (0 for pure skills). */
export function stolenDamage(cardId) {
  return CARDS[cardId].dmg || 0;
}
