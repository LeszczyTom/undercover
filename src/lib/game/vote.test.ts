import { describe, expect, it } from 'vitest'

import {
  eliminate,
  isTie,
  resolveTie,
  startRevote,
  tallyVotes,
} from './vote'
import type { GameState, Player, Role } from './types'

function player(id: number, role: Role, alive = true): Player {
  return { id, role, alive }
}

function state(
  players: Player[],
  overrides: Partial<GameState> = {},
): GameState {
  return {
    phase: 'revote',
    players,
    pair: null,
    side: null,
    round: 1,
    currentVoter: null,
    votes: {},
    tiedIds: null,
    eliminatedId: null,
    winner: null,
    scores: null,
    ...overrides,
  }
}

describe('tallyVotes', () => {
  it('returns a unique winner when there is no tie', () => {
    // 0→3, 1→3, 2→2: player 3 has 2 votes, player 2 has 1.
    const tally = tallyVotes({ 0: 3, 1: 3, 2: 2 })
    expect(tally.maxCount).toBe(2)
    expect(tally.tiedIds).toEqual([3])
  })

  it('detects a two-way tie', () => {
    // Targets: 2 (from voters 0 and 2) and 3 (from voters 1 and 3).
    const tally = tallyVotes({ 0: 2, 1: 3, 2: 2, 3: 3 })
    expect(isTie(tally)).toBe(true)
    expect(tally.maxCount).toBe(2)
    expect([...tally.tiedIds].sort()).toEqual([2, 3])
  })

  it('detects a multi-way tie', () => {
    // Each voter targets a different player: 4-way tie.
    const tally = tallyVotes({ 0: 1, 1: 2, 2: 3, 3: 0 })
    expect(isTie(tally)).toBe(true)
    expect([...tally.tiedIds].sort()).toEqual([0, 1, 2, 3])
  })

  it('handles a single voter', () => {
    const tally = tallyVotes({ 0: 2 })
    expect(tally.maxCount).toBe(1)
    expect(tally.tiedIds).toEqual([2])
  })

  it('handles empty votes defensively', () => {
    const tally = tallyVotes({})
    expect(tally.maxCount).toBe(0)
    expect(tally.tiedIds).toEqual([])
  })
})

describe('isTie', () => {
  it('is false for a unique top candidate', () => {
    expect(isTie({ maxCount: 3, tiedIds: [1] })).toBe(false)
  })

  it('is true for several top candidates', () => {
    expect(isTie({ maxCount: 2, tiedIds: [1, 2] })).toBe(true)
  })
})

describe('startRevote', () => {
  it('moves to revote with the tied set and resets the votes', () => {
    const players = [player(0, 'civilian'), player(1, 'undercover')]
    const s = state(players, {
      phase: 'vote',
      currentVoter: 1,
      votes: { 0: 1, 1: 0 },
    })
    const next = startRevote(s, [0, 1])
    expect(next.phase).toBe('revote')
    expect(next.tiedIds).toEqual([0, 1])
    expect(next.votes).toEqual({})
    expect(next.currentVoter).toBe(0) // first alive player
  })

  it('does not mutate the original state', () => {
    const s = state([player(0, 'civilian')], { phase: 'vote', votes: { 0: 0 } })
    const snapshot = structuredClone(s)
    startRevote(s, [0])
    expect(s).toEqual(snapshot)
  })
})

describe('eliminate', () => {
  it('marks the player dead and moves to reveal', () => {
    const players = [player(0, 'civilian'), player(1, 'undercover')]
    const next = eliminate(state(players, { phase: 'vote' }), 1)
    expect(next.phase).toBe('reveal')
    expect(next.eliminatedId).toBe(1)
    expect(next.players[1].alive).toBe(false)
    expect(next.players[0].alive).toBe(true)
    expect(next.currentVoter).toBeNull()
    expect(next.votes).toEqual({})
    expect(next.tiedIds).toBeNull()
  })

  it('does not mutate the original state', () => {
    const s = state([player(0, 'civilian'), player(1, 'undercover')])
    const snapshot = structuredClone(s)
    eliminate(s, 0)
    expect(s).toEqual(snapshot)
  })
})

describe('resolveTie', () => {
  const tied = [1, 3]
  const players = [
    player(0, 'civilian'),
    player(1, 'civilian'),
    player(2, 'civilian'),
    player(3, 'undercover'),
  ]

  it('eliminates the chosen tied player during the revote phase', () => {
    const s = state(players, { phase: 'revote', tiedIds: tied })
    const next = resolveTie(s, 3)
    expect(next.phase).toBe('reveal')
    expect(next.eliminatedId).toBe(3)
    expect(next.players[3].alive).toBe(false)
  })

  it('throws when the choice is not one of the tied players', () => {
    const s = state(players, { phase: 'revote', tiedIds: tied })
    expect(() => resolveTie(s, 0)).toThrow('tied')
    expect(() => resolveTie(s, 2)).toThrow('tied')
  })

  it('throws when not in the revote phase', () => {
    const s = state(players, { phase: 'vote', tiedIds: tied })
    expect(() => resolveTie(s, 1)).toThrow('revote')
  })

  it('throws while a revote is still in progress (a voter is pending)', () => {
    const s = state(players, {
      phase: 'revote',
      tiedIds: tied,
      currentVoter: 0,
    })
    expect(() => resolveTie(s, 1)).toThrow('tied revote')
  })

  it('does not mutate the original state', () => {
    const s = state(players, { phase: 'revote', tiedIds: tied })
    const snapshot = structuredClone(s)
    resolveTie(s, 1)
    expect(s).toEqual(snapshot)
  })
})