/**
 * Seeded, deterministic pseudo-random number generator.
 *
 * Mulberry32: small, fast, and fully deterministic from a numeric seed.
 * All randomness in the game lives in `deal.ts`; everything downstream
 * (votes, guesses, fallbacks) is deterministic.
 */

/**
 * Creates a PRNG seeded with a numeric value.
 *
 * @param seed - numeric seed; the same seed always produces the same sequence.
 * @returns a function yielding numbers in `[0, 1)`.
 */
export function createRng(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}