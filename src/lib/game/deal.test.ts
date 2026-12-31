import { describe, expect, it } from 'vitest'

import { deal, drawPair, suggestedUndercovers } from './deal'
import type { WordPair } from './types'

const pairs: WordPair[] = [
  { civilian: 'pomme', undercover: 'poire', category: 'fruits' },
  { civilian: 'chat', undercover: 'chien', category: 'animaux' },
  { civilian: 'mer', undercover: 'océan', category: 'nature' },
  { civilian: 'pain', undercover: 'brioche', category: 'nourriture' },
]

describe('suggestedUndercovers', () => {
  it('returns max(1, floor(n / 4))', () => {
    const table: Array<[number, number]> = [
      [3, 1],
      [4, 1],
      [5, 1],
      [7, 1],
      [8, 2],
      [9, 2],
      [11, 2],
      [12, 3],
      [16, 4],
      [20, 5],
    ]
    for (const [n, expected] of table) {
      expect(suggestedUndercovers(n)).toBe(expected)
    }
  })
})

describe('drawPair', () => {
  it('throws on an empty word list', () => {
    expect(() => drawPair([], 1)).toThrow('empty')
  })

  it('returns a member of the list', () => {
    for (const seed of [0, 1, 99, 12345]) {
      expect(pairs).toContainEqual(drawPair(pairs, seed))
    }
  })

  it('is deterministic: the same seed draws the same pair', () => {
    expect(drawPair(pairs, 42)).toEqual(drawPair(pairs, 42))
  })

  it('can draw different pairs for different seeds', () => {
    const drawn = new Set(Array.from({ length: 50 }, (_, s) => drawPair(pairs, s)))
    expect(drawn.size).toBeGreaterThan(1)
  })
})

describe('deal', () => {
  const config = { playerCount: 6, undercoverCount: 1, mrWhite: false }

  it('throws on an empty word list', () => {
    expect(() => deal([], config, 1)).toThrow('empty')
  })

  it('is deterministic: the same seed produces the same deal', () => {
    const a = deal(pairs, config, 2026)
    const b = deal(pairs, config, 2026)
    expect(a).toEqual(b)
  })

  it('draws the same pair as drawPair for the same seed', () => {
    const result = deal(pairs, config, 7)
    expect(result.pair).toEqual(drawPair(pairs, 7))
  })

  it('assigns every player id exactly once', () => {
    const { players } = deal(pairs, config, 3)
    expect(players.map((p) => p.id)).toEqual([0, 1, 2, 3, 4, 5])
    expect(players.every((p) => p.alive)).toBe(true)
  })

  it('assigns the requested role counts', () => {
    const withMrWhite = { playerCount: 8, undercoverCount: 2, mrWhite: true }
    const { players } = deal(pairs, withMrWhite, 11)
    const count = (role: string) => players.filter((p) => p.role === role).length
    expect(count('undercover')).toBe(2)
    expect(count('mrwhite')).toBe(1)
    expect(count('civilian')).toBe(5)
  })

  it('gives civilians one shared word, undercovers the other, Mr. White none', () => {
    const { pair, side, players } = deal(pairs, config, 5)
    const civilianWord = side === 'civilian' ? pair.civilian : pair.undercover
    const undercoverWord = side === 'civilian' ? pair.undercover : pair.civilian

    for (const p of players) {
      if (p.role === 'civilian') expect(p.word).toBe(civilianWord)
      if (p.role === 'undercover') expect(p.word).toBe(undercoverWord)
      if (p.role === 'mrwhite') expect(p.word).toBeUndefined()
    }
    expect(civilianWord).not.toBe(undercoverWord)
  })

  it('varies role assignment across seeds', () => {
    // With 6 players and 1 undercover, not every seed lands on the same id.
    const ids = new Set(
      Array.from({ length: 30 }, (_, seed) => {
        const { players } = deal(pairs, config, seed)
        return players.find((p) => p.role === 'undercover')?.id
      }),
    )
    expect(ids.size).toBeGreaterThan(1)
  })
})