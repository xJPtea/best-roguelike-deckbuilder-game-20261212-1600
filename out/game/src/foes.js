// The enemies: name, hit points, the damage their attacks deal, and the
// pattern of intents they cycle through. Intents are shown before the hit,
// so every turn is a small plan.
export const FOES = {
  moth: {
    id: 'moth', name: 'Ink Moth', hp: 28, color: '#b78cff', glyph: 'M',
    intents: [{ kind: 'atk', dmg: 5 }, { kind: 'atk', dmg: 7 }, { kind: 'block', block: 6 }],
  },
  rat: {
    id: 'rat', name: 'Gutter Rat', hp: 24, color: '#c98f4e', glyph: 'R',
    intents: [{ kind: 'atk', dmg: 6 }, { kind: 'atk', dmg: 6 }, { kind: 'buff', dmg: 3 }],
  },
  imp: {
    id: 'imp', name: 'Dust Imp', hp: 30, color: '#e05d5d', glyph: 'I',
    intents: [{ kind: 'atk', dmg: 8 }, { kind: 'block', block: 8 }, { kind: 'atk', dmg: 5 }],
  },
  wasp: {
    id: 'wasp', name: 'Paper Wasp', hp: 26, color: '#f2d24b', glyph: 'W',
    intents: [{ kind: 'atk', dmg: 4 }, { kind: 'atk', dmg: 9 }, { kind: 'atk', dmg: 4 }],
  },
  warden: {
    id: 'warden', name: 'Gutter Warden', hp: 90, color: '#7fb3ff', glyph: 'G', elite: true,
    intents: [{ kind: 'atk', dmg: 12 }, { kind: 'block', block: 12 }, { kind: 'atk', dmg: 10 }, { kind: 'atk', dmg: 14 }],
  },
  knight: {
    id: 'knight', name: 'Margin Knight', hp: 110, color: '#8fe3c0', glyph: 'K', elite: true,
    intents: [{ kind: 'atk', dmg: 14 }, { kind: 'atk', dmg: 11 }, { kind: 'block', block: 14 }, { kind: 'buff', dmg: 4 }],
  },
  archivist: {
    id: 'archivist', name: 'THE ARCHIVIST', hp: 130, color: '#ffd166', glyph: 'A', boss: true,
    intents: [{ kind: 'stolen', dmg: 0 }, { kind: 'atk', dmg: 16 }, { kind: 'stolen', dmg: 0 }, { kind: 'block', block: 16 }],
  },
};

export const FLOOR_FOES = ['moth', 'rat', 'imp', 'wasp'];
export const ELITE_FOES = { 4: 'warden', 7: 'knight' };

/** A live enemy for a floor: scaled hit points, fresh intent cycle. */
export function makeFoe(foeId, floor) {
  const def = FOES[foeId];
  const scale = 1 + (floor - 1) * 0.08;
  const hp = Math.round(def.hp * scale);
  return {
    id: def.id, name: def.name, color: def.color, glyph: def.glyph,
    elite: !!def.elite, boss: !!def.boss,
    hp, maxHp: hp, block: 0, intentIndex: 0, buff: 0,
    intents: def.intents,
  };
}

/** The intent the enemy will act on this turn. */
export function currentIntent(foe) {
  return foe.intents[foe.intentIndex % foe.intents.length];
}
