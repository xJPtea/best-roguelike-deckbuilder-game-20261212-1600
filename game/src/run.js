// The run: ten floors, the map that joins them, the deck that grows, the
// relics, the gold, and the boss's stolen hand. One run object carries the
// whole game; screens are just views over it.
import { makeRng, pickOne, rollInt, shuffle } from './rng.js';
import { CARDS, REWARD_POOL, STARTER_DECK, makeCard } from './cards.js';
import { ELITE_FOES, FLOOR_FOES, makeFoe } from './foes.js';

export const MAX_FLOOR = 10;
export const ENERGY_MAX = 3;
export const HAND_SIZE = 5;

export const RELICS = {
  quill: { id: 'quill', name: 'Brass Quill', text: 'Draw +1 card each turn.' },
  seal: { id: 'seal', name: 'Wax Seal', text: 'Start each combat with 6 Block.' },
  page: { id: 'page', name: 'Torn Page', text: 'First discard each turn: +1 Energy.' },
};

const FLOOR_TYPES = {
  1: 'fight', 2: 'fight', 3: 'fight', 4: 'elite', 5: 'rest',
  6: 'fight', 7: 'elite', 8: 'shop', 9: 'fight', 10: 'boss',
};

const NODE_LABEL = { fight: 'FIGHT', elite: 'ELITE', rest: 'REST', shop: 'SHOP', boss: 'BOSS' };

/** Build the branching map: three columns, ten rows, each row one floor. */
export function buildMap(rng) {
  const rows = [];
  for (let floor = 1; floor <= MAX_FLOOR; floor += 1) {
    const type = FLOOR_TYPES[floor];
    const cols = floor === 10 ? [1] : [0, 1, 2];
    const nodes = cols.map((col) => ({
      floor, col, type, label: NODE_LABEL[type],
      // A side room sometimes swaps its type for variety, never on floor 1 or 10.
      alt: false,
    }));
    if (floor > 1 && floor < 10) {
      const swap = pickOne(rng, [0, 1, 2]);
      const altType = type === 'fight' ? 'rest' : 'fight';
      if (nodes[swap]) { nodes[swap].type = altType; nodes[swap].label = NODE_LABEL[altType]; nodes[swap].alt = true; }
    }
    rows.push(nodes);
  }
  return rows;
}

export function startRun(seed) {
  const rng = makeRng(seed);
  const run = {
    seed,
    rng,
    screen: 'map',
    floor: 1,
    col: 1,
    hp: 70,
    maxHp: 70,
    gold: 40,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: ['quill', 'seal', 'page'],
    stolen: {},          // cardId -> how many the boss holds
    stolenOrder: [],      // first-seen order, for the panel
    discardCounts: {},    // cardId -> times the player discarded it
    map: buildMap(rng),
    combat: null,
    reward: null,
    shop: null,
    rest: null,
    log: [],
    stats: { combatsWon: 0, cardsPlayed: 0, damageDealt: 0, discarded: 0, goldEarned: 0 },
    runWon: false,
    runLost: false,
    startedAt: 0,
    message: '',
  };
  return run;
}

/** How many cards the boss has stolen in total. */
export function stolenTotal(run) {
  return Object.values(run.stolen).reduce((a, b) => a + b, 0);
}

/** The card the player discarded most, for the Archivist's memory line. */
export function mostDiscarded(run) {
  let best = null;
  let bestCount = 0;
  for (const [id, count] of Object.entries(run.discardCounts)) {
    if (count > bestCount) { best = id; bestCount = count; }
  }
  return best ? { id: best, name: CARDS[best].name, count: bestCount } : null;
}

/** The boss's taunt, built from what the player actually did. */
export function archivistLine(run) {
  const most = mostDiscarded(run);
  if (!most) return 'Discard something. I am collecting.';
  if (most.count === 1) return `You discarded ${most.name} once. I kept it.`;
  return `You discarded ${most.name} ${most.count} times. I kept every one.`;
}

/** Enter the room at (floor, col): start its combat, shop, or rest. */
export function enterNode(run, floor, col) {
  run.floor = floor;
  run.col = col;
  const node = run.map[floor - 1].find((n) => n.col === col);
  const type = node ? node.type : FLOOR_TYPES[floor];
  if (type === 'shop') { openShop(run); return; }
  if (type === 'rest') { openRest(run); return; }
  startCombat(run, type);
}

/** Set up a combat against the foe for this floor's room type. */
export function startCombat(run, type) {
  let foeId;
  if (type === 'boss') foeId = 'archivist';
  else if (type === 'elite') foeId = ELITE_FOES[run.floor] || 'warden';
  else foeId = pickOne(run.rng, FLOOR_FOES);
  const foe = makeFoe(foeId, run.floor);
  run.combat = {
    foe,
    turn: 1,
    energy: ENERGY_MAX,
    block: run.relics.includes('seal') ? 6 : 0,
    hand: [],
    drawPile: shuffle(run.rng, run.deck.map((c) => ({ uid: c.uid, id: c.id }))),
    discardPile: [],
    exhaustPile: [],
    log: [],
    selected: -1,
    hover: -1,
    floats: [],
    pageDiscarded: false,
    over: false,
  };
  run.screen = 'combat';
  drawCards(run, HAND_SIZE + (run.relics.includes('quill') ? 1 : 0));
  pushLog(run, `Floor ${run.floor}: ${foe.name} appears (${foe.hp} HP).`);
  if (run.relics.includes('seal')) pushLog(run, 'Wax Seal: +6 Block at combat start.');
}

/** Draw `n` cards, reshuffling the discard pile when the draw pile runs out. */
export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i += 1) {
    if (c.drawPile.length === 0) {
      if (c.discardPile.length === 0) return;
      c.drawPile = shuffle(run.rng, c.discardPile);
      c.discardPile = [];
      pushLog(run, 'Discard pile shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

export function pushLog(run, text) {
  const target = run.combat ? run.combat.log : run.log;
  target.push(text);
  while (target.length > 6) target.shift();
}

/** Offer three reward cards after a combat win. */
export function openReward(run) {
  const pool = shuffle(run.rng, [...REWARD_POOL]);
  run.reward = pool.slice(0, 3);
  run.screen = 'reward';
}

/** Open the shop: three cards for sale, one relic, one card removal. */
export function openShop(run) {
  const pool = shuffle(run.rng, [...REWARD_POOL]);
  run.shop = {
    cards: pool.slice(0, 3).map((id) => ({ id, price: 45 + rollInt(run.rng, 30) })),
    relicPrice: 120,
    removePrice: 75,
    bought: [],
  };
  run.screen = 'shop';
}

/** Open the rest site: heal or upgrade a card. */
export function openRest(run) {
  run.rest = { healed: false, upgraded: false };
  run.screen = 'rest';
}

/** The next floor's node columns the player may step to. */
export function nextNodes(run) {
  if (run.floor >= MAX_FLOOR) return [];
  return run.map[run.floor].map((n) => n.col);
}
