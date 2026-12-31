import { describe, expect, it } from 'vitest'

import { createRng } from './random'

describe('createRng', () => {
  it('is deterministic: the same seed produces the same sequence', () => {
    const a = createRng(42)
    const b = createRng(42)
    const seqA = Array.from({ length: 20 }, () => a())
    const seqB = Array.from({ length: 20 }, () => b())
    expect(seqA).toEqual(seqB)
  })

  it('produces values in [0, 1)', () => {
    const rng = createRng(123)
    for (let i = 0; i < 1000; i++) {
      const v = rng()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  it('produces different sequences for different seeds', () => {
    const seq = (seed: number) =>
      Array.from({ length: 10 }, () => createRng(seed)())
    expect(seq(1)).not.toEqual(seq(2))
  })

  it('handles seed 0 and negative seeds without crashing', () => {
    expect(() => createRng(0)()).not.toThrow()
    expect(() => createRng(-7)()).not.toThrow()
    expect(Number.isFinite(createRng(-7)())).toBe(true)
  })

  it('roughly spreads values across [0, 1)', () => {
    const rng = createRng(7)
    const buckets = [0, 0, 0, 0, 0]
    const n = 5000
    for (let i = 0; i < n; i++) {
      buckets[Math.min(4, Math.floor(rng() * 5))]++
    }
    for (const count of buckets) {
      // Each bucket should hold a reasonable share of the draws.
      expect(count).toBeGreaterThan(n * 0.1)
      expect(count).toBeLessThan(n * 0.3)
    }
  })
})