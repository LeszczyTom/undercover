import { describe, expect, it } from 'vitest'

import { ROLE_POINTS, computeScores, teamOf } from './score'
import type { Player, Role } from './types'

function player(id: number, role: Role, alive = true): Player {
  return { id, role, alive }
}

describe('ROLE_POINTS', () => {
  it('holds the locked points table', () => {
    expect(ROLE_POINTS).toEqual({ civilian: 2, undercover: 10, mrwhite: 6 })
  })
})

describe('teamOf', () => {
  it('maps civilian to the civilians team', () => {
    expect(teamOf('civilian')).toBe('civilians')
  })

  it('maps undercover and mrwhite to the infiltrators team', () => {
    expect(teamOf('undercover')).toBe('infiltrators')
    expect(teamOf('mrwhite')).toBe('infiltrators')
  })
})

describe('computeScores', () => {
  it('scores the winning civilians team, eliminated members included', () => {
    // Civilians win; player 0 was eliminated earlier but still scores.
    const players = [
      player(0, 'civilian', false),
      player(1, 'civilian'),
      player(2, 'civilian'),
      player(3, 'undercover', false),
    ]
    expect(computeScores(players, 'civilians')).toEqual([2, 2, 2, 0])
  })

  it('scores the winning infiltrators team, Mr. White included even if eliminated earlier', () => {
    const players = [
      player(0, 'civilian', false),
      player(1, 'civilian', false),
      player(2, 'undercover'),
      player(3, 'mrwhite', false),
    ]
    expect(computeScores(players, 'infiltrators')).toEqual([0, 0, 10, 6])
  })

  it('gives losers 0', () => {
    const players = [
      player(0, 'civilian'),
      player(1, 'civilian'),
      player(2, 'undercover'),
    ]
    expect(computeScores(players, 'infiltrators')).toEqual([0, 0, 10])
    expect(computeScores(players, 'civilians')).toEqual([2, 2, 0])
  })

  it('returns scores indexed by player id regardless of array order', () => {
    const players = [
      player(2, 'undercover'),
      player(0, 'civilian'),
      player(1, 'civilian'),
    ]
    expect(computeScores(players, 'civilians')).toEqual([2, 2, 0])
  })
})