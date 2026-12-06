// A tiny seeded random generator (mulberry32) so ?seed=N always deals the same night:
// the same gull, the same wave phase, the same glints. Nothing here touches Math.random
// once the seed is set, which keeps the screenshot scenes deterministic.
export function createRandom(seed) {
  let value = seed >>> 0;
  return function next() {
    value = (value + 0x6d2b79f5) >>> 0;
    let t = value;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
