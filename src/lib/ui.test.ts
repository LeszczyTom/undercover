import { describe, expect, it } from 'vitest'

import { playerName, roleLabel, teamLabel } from './ui'

describe('playerName', () => {
  it('numbers players from 1', () => {
    expect(playerName(0)).toBe('Joueur 1')
    expect(playerName(4)).toBe('Joueur 5')
    expect(playerName(19)).toBe('Joueur 20')
  })
})

describe('roleLabel', () => {
  it('labels every role in French', () => {
    expect(roleLabel('civilian')).toBe('Civil')
    expect(roleLabel('undercover')).toBe('Undercover')
    expect(roleLabel('mrwhite')).toBe('Mr. White')
  })
})

describe('teamLabel', () => {
  it('labels both teams for victory banners', () => {
    expect(teamLabel('civilians')).toBe('des civils')
    expect(teamLabel('infiltrators')).toBe('des infiltrateurs')
  })
})
