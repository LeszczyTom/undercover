import { describe, expect, it } from 'vitest'

import { createInitialState, maxUndercovers, transition } from './machine'
import type { GameState, Player, Role, WordPair } from './types'

const pairs: WordPair[] = [
  { civilian: 'pomme', undercover: 'poire', category: 'fruits' },
]

function makeGame(
  roles: readonly Role[],
  overrides: Partial<GameState> = {},
): GameState {
  const players: Player[] = roles.map((role, id) => ({
    id,
    role,
    word:
      role === 'civilian' ? 'pomme' : role === 'undercover' ? 'poire' : undefined,
    alive: true,
  }))
  return {
    phase: 'vote',
    players,
    pair: pairs[0],
    side: 'civilian',
    round: 1,
    currentVoter: players[0]?.id ?? null,
    votes: {},
    tiedIds: null,
    eliminatedId: null,
    winner: null,
    scores: null,
    ...overrides,
  }
}

/** Casts a sequence of votes through the machine, in order. */
function castAll(
  state: GameState,
  votes: ReadonlyArray<readonly [number, number]>,
): GameState {
  let s = state
  for (const [voterId, targetId] of votes) {
    s = transition(s, { type: 'vote', voterId, targetId })
  }
  return s
}

function vote(state: GameState, voterId: number, targetId: number): GameState {
  return transition(state, { type: 'vote', voterId, targetId })
}

describe('createInitialState', () => {
  it('is the setup phase with nothing dealt', () => {
    const s = createInitialState()
    expect(s.phase).toBe('setup')
    expect(s.players).toEqual([])
    expect(s.pair).toBeNull()
    expect(s.round).toBe(0)
    expect(s.winner).toBeNull()
    expect(s.scores).toBeNull()
  })
})

describe('start', () => {
  it('deals a game: phase deal, round 1, everyone alive', () => {
    const s = transition(createInitialState(), {
      type: 'start',
      playerCount: 6,
      undercoverCount: 1,
      mrWhite: false,
      pairs,
      seed: 9,
    })
    expect(s.phase).toBe('deal')
    expect(s.round).toBe(1)
    expect(s.players).toHaveLength(6)
    expect(s.players.every((p) => p.alive)).toBe(true)
    expect(s.pair).toEqual(pairs[0])
    expect(s.side).not.toBeNull()
  })

  it('is deterministic: the same seed produces the same deal', () => {
    const action = {
      type: 'start',
      playerCount: 6,
      undercoverCount: 1,
      mrWhite: true,
      pairs,
      seed: 2026,
    } as const
    const a = transition(createInitialState(), action)
    const b = transition(createInitialState(), action)
    expect(a).toEqual(b)
  })

  it('throws on an empty word list', () => {
    expect(() =>
      transition(createInitialState(), {
        type: 'start',
        playerCount: 4,
        undercoverCount: 1,
        mrWhite: false,
        pairs: [],
        seed: 1,
      }),
    ).toThrow('empty')
  })

  it('throws when started from a non-setup phase', () => {
    expect(() =>
      transition(makeGame(['civilian', 'civilian', 'undercover']), {
        type: 'start',
        playerCount: 3,
        undercoverCount: 1,
        mrWhite: false,
        pairs,
        seed: 1,
      }),
    ).toThrow('setup')
  })
})

describe('setup validation', () => {
  const start = (
    playerCount: number,
    undercoverCount: number,
    mrWhite: boolean,
  ) =>
    transition(createInitialState(), {
      type: 'start',
      playerCount,
      undercoverCount,
      mrWhite,
      pairs,
      seed: 1,
    })

  it('rejects player counts outside 3–20', () => {
    expect(() => start(2, 1, false)).toThrow('3 and 20')
    expect(() => start(21, 1, false)).toThrow('3 and 20')
    expect(() => start(0, 1, false)).toThrow('3 and 20')
    expect(() => start(4.5, 1, false)).toThrow('3 and 20')
  })

  it('rejects undercover counts below 1 or non-integer', () => {
    expect(() => start(6, 0, false)).toThrow('at least 1')
    expect(() => start(6, -1, false)).toThrow('at least 1')
    expect(() => start(6, 1.5, false)).toThrow('at least 1')
  })

  it('requires at least 2 civilians', () => {
    // n=6, u=5 → 1 civilian.
    expect(() => start(6, 5, false)).toThrow('2 civilians')
    // n=5, u=3 → 2 civilians is fine; u=4 → 1 civilian.
    expect(start(5, 3, false).phase).toBe('deal')
    expect(() => start(5, 4, false)).toThrow('2 civilians')
  })

  it('rejects Mr. White setups leaving fewer than 2 civilians', () => {
    // n=3 + Mr. White is invalid (minimum n = 4 with Mr. White).
    expect(() => start(3, 1, true)).toThrow('2 civilians')
    // n=4 + Mr. White: undercovers must be in [1, 1].
    expect(() => start(4, 2, true)).toThrow('2 civilians')
    // n=5 + Mr. White: undercovers must be in [1, 2].
    expect(() => start(5, 3, true)).toThrow('2 civilians')
  })

  it('accepts the boundary setups', () => {
    // n=3, u=1, no Mr. White → 2 civilians.
    expect(start(3, 1, false).phase).toBe('deal')
    // n=4 + Mr. White, u=1 → 2 civilians.
    expect(start(4, 1, true).phase).toBe('deal')
    // n=20, u=18 → 2 civilians.
    expect(start(20, 18, false).phase).toBe('deal')
    // n=20 + Mr. White, u=17 → 2 civilians.
    expect(start(20, 17, true).phase).toBe('deal')
  })
})

describe('maxUndercovers', () => {
  const start = (
    playerCount: number,
    undercoverCount: number,
    mrWhite: boolean,
  ) =>
    transition(createInitialState(), {
      type: 'start',
      playerCount,
      undercoverCount,
      mrWhite,
      pairs,
      seed: 1,
    })

  it('leaves room for exactly 2 civilians', () => {
    expect(maxUndercovers(3, false)).toBe(1)
    expect(maxUndercovers(5, false)).toBe(3)
    expect(maxUndercovers(20, false)).toBe(18)
    expect(maxUndercovers(4, true)).toBe(1)
    expect(maxUndercovers(5, true)).toBe(2)
    // 3 players with Mr. White cannot host any setup: no room left.
    expect(maxUndercovers(3, true)).toBe(0)
  })

  it('bounds the startable range: max starts, max + 1 does not', () => {
    for (const mrWhite of [false, true]) {
      for (const n of [3, 5, 8, 12, 20]) {
        const max = maxUndercovers(n, mrWhite)
        if (max >= 1) {
          expect(start(n, max, mrWhite).phase).toBe('deal')
        }
        expect(() => start(n, max + 1, mrWhite)).toThrow('2 civilians')
      }
    }
  })
})

describe('phase advancement (next)', () => {
  it('walks deal → clues → discussion → vote', () => {
    let s = transition(createInitialState(), {
      type: 'start',
      playerCount: 5,
      undercoverCount: 1,
      mrWhite: false,
      pairs,
      seed: 4,
    })
    expect(s.phase).toBe('deal')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('clues')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('discussion')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('vote')
    expect(s.currentVoter).toBe(0)
    expect(s.votes).toEqual({})
  })

  it('refuses to advance from phases that need their own action', () => {
    expect(() => transition(createInitialState(), { type: 'next' })).toThrow(
      'cannot advance',
    )
    const voting = makeGame(['civilian', 'civilian', 'undercover'])
    expect(() => transition(voting, { type: 'next' })).toThrow('cannot advance')
    const guessing = makeGame(['civilian', 'civilian', 'undercover'], {
      phase: 'guess',
      eliminatedId: 2,
    })
    expect(() => transition(guessing, { type: 'next' })).toThrow(
      'cannot advance',
    )
    const ended = makeGame(['civilian'], {
      phase: 'ended',
      winner: 'civilians',
      scores: [2],
    })
    expect(() => transition(ended, { type: 'next' })).toThrow('cannot advance')
  })
})

describe('E2E: civilians win', () => {
  it('eliminating the last Undercover ends the game for the civilians', () => {
    // [C, C, C, U]: everyone but the Undercover votes him out.
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover']), [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 0],
    ])
    expect(s.phase).toBe('reveal')
    expect(s.eliminatedId).toBe(3)
    expect(s.players[3]?.alive).toBe(false)
    expect(s.winner).toBeNull() // not decided until the reveal is left

    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toBe('civilians')
    expect(s.scores).toEqual([2, 2, 2, 0])
  })
})

describe('E2E: infiltrators win', () => {
  it('reaching 1 civilian ends the game for the infiltrators', () => {
    // [C, C, U]: a civilian is voted out → 1 civilian remains.
    const s = castAll(makeGame(['civilian', 'civilian', 'undercover']), [
      [0, 1],
      [1, 0],
      [2, 0],
    ])
    expect(s.phase).toBe('reveal')
    const ended = transition(s, { type: 'next' })
    expect(ended.phase).toBe('ended')
    expect(ended.winner).toBe('infiltrators')
    expect(ended.scores).toEqual([0, 0, 10])
  })
})

describe('E2E: Mr. White guess', () => {
  it('a correct guess wins the game for the infiltrators immediately', () => {
    // [C, C, U, MW]: Mr. White is voted out, game undecided, forced guess.
    let s = castAll(makeGame(['civilian', 'civilian', 'undercover', 'mrwhite']), [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 1],
    ])
    expect(s.phase).toBe('reveal')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('guess') // Mr. White eliminated, game undecided

    s = transition(s, { type: 'guess', guess: 'pomme' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toBe('infiltrators')
    expect(s.scores).toEqual([0, 0, 10, 6])
  })

  it('a wrong guess continues the game, which the civilians then win', () => {
    // [C, C, C, U, MW]: MW out, wrong guess → next round → U out → civilians.
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite']), [
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 0],
      [4, 0],
    ])
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('guess')

    s = transition(s, { type: 'guess', guess: 'banane' })
    expect(s.phase).toBe('clues') // automatic failure → next round
    expect(s.round).toBe(2)
    expect(s.winner).toBeNull()

    s = transition(s, { type: 'next' }) // clues → discussion
    s = transition(s, { type: 'next' }) // discussion → vote
    s = castAll(s, [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 0],
    ])
    expect(s.phase).toBe('reveal')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toBe('civilians')
    expect(s.scores).toEqual([2, 2, 2, 0, 0])
  })

  it('an empty or whitespace-only guess is an automatic failure', () => {
    const guessing = makeGame(['civilian', 'civilian', 'undercover', 'mrwhite'], {
      phase: 'guess',
      eliminatedId: 3,
    })
    const afterEmpty = transition(guessing, { type: 'guess', guess: '   ' })
    expect(afterEmpty.phase).toBe('clues')
    expect(afterEmpty.round).toBe(2)
  })

  it('skips the guess when Mr. White is eliminated while the game is decided', () => {
    // [C, C, C, U, MW]: round 1 removes U, round 2 removes MW — but then all
    // infiltrators are dead, so the game ends without a guess.
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover', 'mrwhite']), [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 0],
      [4, 3],
    ])
    expect(s.eliminatedId).toBe(3)
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('clues') // undecided: MW still alive
    expect(s.round).toBe(2)

    s = transition(s, { type: 'next' }) // → discussion
    s = transition(s, { type: 'next' }) // → vote
    s = castAll(s, [
      [0, 4],
      [1, 4],
      [2, 4],
      [4, 0],
    ])
    expect(s.eliminatedId).toBe(4)
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('ended') // guess skipped, straight to ended
    expect(s.winner).toBe('civilians')
    expect(s.scores).toEqual([2, 2, 2, 0, 0])
  })

  it('scores an earlier-eliminated Mr. White 6 when the infiltrators win later', () => {
    // [C, C, U, MW]: MW out in round 1 (wrong guess), round 2 removes a
    // civilian → infiltrators win; MW scores 6 despite being out early.
    let s = castAll(makeGame(['civilian', 'civilian', 'undercover', 'mrwhite']), [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 0],
    ])
    s = transition(s, { type: 'next' }) // → guess
    s = transition(s, { type: 'guess', guess: 'banane' }) // wrong → round 2
    s = transition(s, { type: 'next' }) // → discussion
    s = transition(s, { type: 'next' }) // → vote
    s = castAll(s, [
      [0, 1],
      [1, 0],
      [2, 0],
    ])
    expect(s.phase).toBe('reveal')
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toBe('infiltrators')
    expect(s.scores).toEqual([0, 0, 10, 6])
  })
})

describe('E2E: tie → revote', () => {
  it('a tied first vote triggers a revote among the tied players', () => {
    // [C, C, C, U]: everyone gets exactly one vote → 4-way tie.
    const s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover']), [
      [0, 1],
      [1, 0],
      [2, 3],
      [3, 2],
    ])
    expect(s.phase).toBe('revote')
    expect([...(s.tiedIds ?? [])].sort()).toEqual([0, 1, 2, 3])
    expect(s.votes).toEqual({})
    expect(s.currentVoter).toBe(0)
  })

  it('a revote with a unique winner eliminates that player', () => {
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover']), [
      [0, 1],
      [1, 0],
      [2, 3],
      [3, 2],
    ])
    expect(s.phase).toBe('revote')
    // Revote: player 1 gets 2 votes, players 2 and 3 get 1 each.
    s = castAll(s, [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 1],
    ])
    expect(s.phase).toBe('reveal')
    expect(s.eliminatedId).toBe(1)
    expect(s.players[1]?.alive).toBe(false)
  })

  it('a revote that ties again falls back to a manual choice among the tied', () => {
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'undercover']), [
      [0, 1],
      [1, 0],
      [2, 3],
      [3, 2],
    ])
    expect(s.phase).toBe('revote')
    // Revote ties between players 1 and 3 (2 votes each).
    s = castAll(s, [
      [0, 1],
      [1, 3],
      [2, 3],
      [3, 1],
    ])
    expect(s.phase).toBe('revote') // still in revote, awaiting the fallback
    expect([...(s.tiedIds ?? [])].sort()).toEqual([1, 3])
    expect(s.currentVoter).toBeNull()

    // A non-tied player is rejected…
    expect(() => transition(s, { type: 'resolveTie', playerId: 0 })).toThrow(
      'tied',
    )
    // …and a tied player resolves the elimination.
    const resolved = transition(s, { type: 'resolveTie', playerId: 3 })
    expect(resolved.phase).toBe('reveal')
    expect(resolved.eliminatedId).toBe(3)
    expect(resolved.players[3]?.alive).toBe(false)
  })
})

describe('E2E: scores include eliminated winners', () => {
  it('an eliminated civilian still scores when the civilians win later', () => {
    // [C, C, C, C, U]: round 1 removes a civilian (game undecided), round 2
    // removes the Undercover → civilians win, the eliminated civilian scores.
    let s = castAll(makeGame(['civilian', 'civilian', 'civilian', 'civilian', 'undercover']), [
      [0, 1],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ])
    expect(s.eliminatedId).toBe(0)
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('clues')
    expect(s.round).toBe(2)

    s = transition(s, { type: 'next' }) // → discussion
    s = transition(s, { type: 'next' }) // → vote
    s = castAll(s, [
      [1, 4],
      [2, 4],
      [3, 4],
      [4, 1],
    ])
    s = transition(s, { type: 'next' })
    expect(s.phase).toBe('ended')
    expect(s.winner).toBe('civilians')
    expect(s.scores).toEqual([2, 2, 2, 2, 0]) // player 0 is dead but scores
  })
})

describe('vote validation', () => {
  it('rejects self-voting', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'])
    expect(() => vote(s, 0, 0)).toThrow('self-voting')
  })

  it('rejects votes out of turn (sequential voting)', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'])
    expect(() => vote(s, 1, 0)).toThrow('turn to vote')
    // After player 0 votes, player 1 is up; player 2 still cannot jump in.
    const after0 = vote(s, 0, 1)
    expect(after0.currentVoter).toBe(1)
    expect(() => vote(after0, 2, 0)).toThrow('turn to vote')
  })

  it('rejects votes from eliminated players', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'], {
      currentVoter: 0,
      players: [
        { id: 0, role: 'civilian', word: 'pomme', alive: false },
        { id: 1, role: 'civilian', word: 'pomme', alive: true },
        { id: 2, role: 'undercover', word: 'poire', alive: true },
      ],
    })
    expect(() => vote(s, 0, 1)).toThrow('eliminated players cannot vote')
  })

  it('rejects votes for eliminated players', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'], {
      players: [
        { id: 0, role: 'civilian', word: 'pomme', alive: true },
        { id: 1, role: 'civilian', word: 'pomme', alive: true },
        { id: 2, role: 'undercover', word: 'poire', alive: false },
      ],
    })
    expect(() => vote(s, 0, 2)).toThrow('cannot vote for an eliminated player')
  })

  it('rejects votes outside the voting phases', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'], {
      phase: 'clues',
      currentVoter: null,
    })
    expect(() => vote(s, 0, 1)).toThrow('vote or revote phase')
  })

  it('restricts revote choices to the tied players', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover', 'undercover'], {
      phase: 'revote',
      tiedIds: [1, 2],
      currentVoter: 0,
    })
    expect(() => vote(s, 0, 3)).toThrow('among the tied players')
    // Voting a tied player is fine…
    expect(vote(s, 0, 1).phase).toBe('revote')
    // …but never yourself.
    const tied = makeGame(['civilian', 'civilian', 'undercover', 'undercover'], {
      phase: 'revote',
      tiedIds: [1, 2],
      currentVoter: 1,
    })
    expect(() => vote(tied, 1, 1)).toThrow('self-voting')
  })

  it('keeps the round unresolved until every survivor has voted (no abstention)', () => {
    const s = makeGame(['civilian', 'civilian', 'civilian', 'undercover'])
    const after2 = castAll(s, [
      [0, 1],
      [1, 2],
    ])
    expect(after2.phase).toBe('vote') // still voting, not resolved early
    expect(after2.currentVoter).toBe(2)
    expect(Object.keys(after2.votes)).toHaveLength(2)
  })
})

describe('resolveTie via the machine', () => {
  it('throws outside the revote phase', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'], {
      phase: 'vote',
      tiedIds: [0, 1],
    })
    expect(() => transition(s, { type: 'resolveTie', playerId: 0 })).toThrow(
      'revote',
    )
  })
})

describe('guess validation', () => {
  it('throws outside the guess phase', () => {
    const s = makeGame(['civilian', 'civilian', 'undercover'])
    expect(() => transition(s, { type: 'guess', guess: 'pomme' })).toThrow(
      'guess phase',
    )
  })
})

describe('immutability', () => {
  it('does not mutate the input state across a full voting round', () => {
    const s = makeGame(['civilian', 'civilian', 'civilian', 'undercover'])
    const snapshot = structuredClone(s)
    castAll(s, [
      [0, 3],
      [1, 3],
      [2, 3],
      [3, 0],
    ])
    expect(s).toEqual(snapshot)
  })
})