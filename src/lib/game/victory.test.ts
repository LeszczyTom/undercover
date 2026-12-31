import { describe, expect, it } from 'vitest'

import {
  checkVictory,
  damerauLevenshtein,
  isGuessCorrect,
  normalizeGuess,
} from './victory'
import type { Player, Role } from './types'

function player(id: number, role: Role, alive = true): Player {
  return { id, role, alive }
}

describe('checkVictory', () => {
  it('returns null while the game is undecided', () => {
    const players = [
      player(0, 'civilian'),
      player(1, 'civilian'),
      player(2, 'undercover'),
    ]
    expect(checkVictory(players)).toBeNull()
  })

  it('civilians win when every Undercover and Mr. White is eliminated', () => {
    const players = [
      player(0, 'civilian'),
      player(1, 'civilian'),
      player(2, 'undercover', false),
      player(3, 'mrwhite', false),
    ]
    expect(checkVictory(players)).toBe('civilians')
  })

  it('infiltrators win when only 1 civilian remains', () => {
    const players = [
      player(0, 'civilian'),
      player(1, 'civilian', false),
      player(2, 'undercover'),
    ]
    expect(checkVictory(players)).toBe('infiltrators')
  })

  it('infiltrators win when no civilian remains', () => {
    const players = [player(0, 'civilian', false), player(1, 'mrwhite')]
    expect(checkVictory(players)).toBe('infiltrators')
  })

  it('treats Mr. White as an infiltrator for the victory conditions', () => {
    // All undercovers dead but Mr. White alive → still undecided.
    const players = [
      player(0, 'civilian'),
      player(1, 'civilian'),
      player(2, 'undercover', false),
      player(3, 'mrwhite'),
    ]
    expect(checkVictory(players)).toBeNull()
  })
})

describe('normalizeGuess', () => {
  it('trims, lowercases, and strips accents', () => {
    expect(normalizeGuess('  Café  ')).toBe('cafe')
    expect(normalizeGuess('ÉLE')).toBe('ele')
    expect(normalizeGuess('POMME')).toBe('pomme')
    expect(normalizeGuess('àû')).toBe('au')
  })

  it('passes œ/æ through unchanged (documented NFD limitation)', () => {
    expect(normalizeGuess('cœur')).toBe('cœur')
    expect(normalizeGuess('Cœur')).toBe(normalizeGuess('cœur'))
  })
})

describe('damerauLevenshtein', () => {
  it('is 0 for identical strings', () => {
    expect(damerauLevenshtein('pomme', 'pomme')).toBe(0)
    expect(damerauLevenshtein('', '')).toBe(0)
  })

  it('counts a substitution as 1 edit', () => {
    expect(damerauLevenshtein('pomme', 'pombe')).toBe(1)
  })

  it('counts an insertion as 1 edit', () => {
    expect(damerauLevenshtein('pomme', 'pommee')).toBe(1)
    expect(damerauLevenshtein('pomme', 'poumme')).toBe(1)
  })

  it('counts a deletion as 1 edit', () => {
    expect(damerauLevenshtein('pommee', 'pomme')).toBe(1)
    expect(damerauLevenshtein('pomme', 'pomm')).toBe(1)
  })

  it('counts a transposition as 1 edit', () => {
    expect(damerauLevenshtein('pain', 'apin')).toBe(1)
    expect(damerauLevenshtein('cafe', 'cfae')).toBe(1)
  })

  it('counts two edits as 2', () => {
    expect(damerauLevenshtein('chat', 'rat')).toBe(2)
    expect(damerauLevenshtein('pom', 'pomme')).toBe(2)
  })

  it('handles empty strings', () => {
    expect(damerauLevenshtein('', 'pomme')).toBe(5)
    expect(damerauLevenshtein('pomme', '')).toBe(5)
  })
})

describe('isGuessCorrect', () => {
  it('accepts an exact match', () => {
    expect(isGuessCorrect('pomme', 'pomme')).toBe(true)
  })

  it('accepts a guess within 1 edit', () => {
    expect(isGuessCorrect('pomms', 'pomme')).toBe(true) // substitution
    expect(isGuessCorrect('pommee', 'pomme')).toBe(true) // insertion
    expect(isGuessCorrect('pomm', 'pomme')).toBe(true) // deletion
    expect(isGuessCorrect('pmome', 'pomme')).toBe(true) // transposition
  })

  it('accepts matches after normalization (café = cafe, accents, case, spaces)', () => {
    expect(isGuessCorrect('café', 'cafe')).toBe(true)
    expect(isGuessCorrect('  CAFÉ ', 'cafe')).toBe(true)
    expect(isGuessCorrect('ÉLÉPHANT', 'elephant')).toBe(true)
  })

  it('rejects a guess 2 edits away', () => {
    expect(isGuessCorrect('pommsx', 'pomme')).toBe(false)
    expect(isGuessCorrect('banane', 'pomme')).toBe(false)
  })

  it('auto-fails an empty or whitespace-only guess, whatever the target', () => {
    expect(isGuessCorrect('', 'pomme')).toBe(false)
    expect(isGuessCorrect('   ', 'pomme')).toBe(false)
    // Even against a 1-letter target where raw DL would be ≤ 1.
    expect(isGuessCorrect('', 'a')).toBe(false)
  })
})