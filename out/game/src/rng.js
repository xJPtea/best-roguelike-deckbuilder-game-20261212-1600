// Small seeded random source so one seed always replays the same run.
// mulberry32: a short, well-known 32-bit generator, written out here in full.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Integer in [0, n). */
export function rollInt(rng, n) {
  return Math.floor(rng() * n);
}

/** Pick one element of `items` using `rng`. */
export function pickOne(rng, items) {
  return items[rollInt(rng, items.length)];
}

/** Fisher-Yates shuffle, in place, driven by `rng`. Returns the array. */
export function shuffle(rng, items) {
  for (let i = items.length - 1; i > 0; i -= 1) {
    const j = rollInt(rng, i + 1);
    const tmp = items[i];
    items[i] = items[j];
    items[j] = tmp;
  }
  return items;
}
