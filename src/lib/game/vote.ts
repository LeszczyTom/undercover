/**
 * Voting: tallying, tie detection, the revote transition, and the manual
 * fallback (`resolveTie`) used when a revote ties again.
 *
 * All transitions are pure `(state, action) => newState`. Randomness does not
 * exist here — everything is deterministic given the recorded votes.
 */

import type { GameState } from './types'

/** Result of tallying a round of votes. */
export type VoteTally = {
  /** Highest number of votes received by any candidate. */
  maxCount: number
  /** Candidate ids at the top of the tally (length ≥ 2 when tied). */
  tiedIds: readonly number[]
}

/**
 * Tallies votes (voter id → target id) and returns the tied set at the top.
 */
export function tallyVotes(
  votes: Readonly<Record<number, number>>,
): VoteTally {
  const counts = new Map<number, number>()
  for (const target of Object.values(votes)) {
    counts.set(target, (counts.get(target) ?? 0) + 1)
  }
  let maxCount = 0
  const tiedIds: number[] = []
  for (const [target, count] of counts) {
    if (count > maxCount) {
      maxCount = count
      tiedIds.length = 0
      tiedIds.push(target)
    } else if (count === maxCount) {
      tiedIds.push(target)
    }
  }
  return { maxCount, tiedIds }
}

/** Whether a tally ended in a tie (several candidates at the top). */
export function isTie(tally: VoteTally): boolean {
  return tally.tiedIds.length > 1
}

/**
 * Applies an elimination: marks the player dead and moves to `reveal`.
 * Every elimination goes through `reveal`, whoever resolved it (tally or
 * manual fallback).
 */
export function eliminate(state: GameState, playerId: number): GameState {
  return {
    ...state,
    phase: 'reveal',
    eliminatedId: playerId,
    players: state.players.map((p) =>
      p.id === playerId ? { ...p, alive: false } : p,
    ),
    currentVoter: null,
    votes: {},
    tiedIds: null,
  }
}

/**
 * Starts a revote: all survivors vote again, restricted to the tied players.
 * Tied players may vote for other tied players, never for themselves.
 */
export function startRevote(
  state: GameState,
  tiedIds: readonly number[],
): GameState {
  const firstVoter = state.players.find((p) => p.alive)?.id ?? null
  return {
    ...state,
    phase: 'revote',
    tiedIds,
    votes: {},
    currentVoter: firstVoter,
  }
}

/**
 * Manual fallback when a revote ties again: the host resolves the outcome by
 * entering one of the tied players, who is then eliminated.
 *
 * Available only once the revote has actually completed in a tie, which the
 * state encodes as `currentVoter === null` (during an in-progress revote a
 * voter is always pending, and a resolved revote has already left the phase).
 *
 * @throws if not awaiting a manual fallback, or if `playerId` is not one of
 * the tied players.
 */
export function resolveTie(state: GameState, playerId: number): GameState {
  if (state.phase !== 'revote') {
    throw new Error('resolveTie is only valid during the revote phase')
  }
  if (state.currentVoter !== null) {
    throw new Error(
      'the manual fallback is only available after a tied revote',
    )
  }
  if (!state.tiedIds?.includes(playerId)) {
    throw new Error('The manual choice must be one of the tied players')
  }
  return eliminate(state, playerId)
}