// Covers use navy, marigold and coral (.cover-0 to .cover-2 in main.css).
function hash(seed) {
  let h = 2166136261
  for (const ch of String(seed || 'athar')) h = Math.imul(h ^ ch.codePointAt(0), 16777619)
  return h >>> 0
}

/** `step` is the position among siblings, so neighbours never match. Without it the seed decides. */
export const coverIndex = (seed, step) => (step === undefined ? hash(seed) : step) % 3
