/**
 * The game state machine: pure phase transitions composing dealing, voting,
 * victory checks, and scoring. Setup validation lives here.
 *
 * `setup → deal → clues → discussion → vote → (revote) → reveal → (guess) → ended`
 *
 * Randomness exists only in the `start` action (via `deal`); afterwards every
 * transition is deterministic.
 */

import { computeScores } from './score'
import { checkVictory, isGuessCorrect } from './victory'
import { deal } from './deal'
import { eliminate, isTie, resolveTie, startRevote, tallyVotes } from './vote'
import type { GameState, Team, WordPair } from './types'

/** Actions accepted by {@link transition}. */
export type Action =
  | {
      type: 'start'
      playerCount: number
      undercoverCount: number
      mrWhite: boolean
      pairs: readonly WordPair[]
      seed: number
    }
  | { type: 'next' }
  | { type: 'vote'; voterId: number; targetId: number }
  | { type: 'resolveTie'; playerId: number }
  | { type: 'guess'; guess: string }

type StartAction = Extract<Action, { type: 'start' }>
type VoteAction = Extract<Action, { type: 'vote' }>

/** The initial state: the setup phase, nothing dealt yet. */
export function createInitialState(): GameState {
  return {
    phase: 'setup',
    players: [],
    pair: null,
    side: null,
    round: 0,
    currentVoter: null,
    votes: {},
    tiedIds: null,
    eliminatedId: null,
    winner: null,
    scores: null,
  }
}

/**
 * Pure state transition: `(state, action) => newState`.
 *
 * @throws on an action invalid for the current phase, or on invalid setup,
 * vote, or manual-fallback choices (see the individual modules).
 */
export function transition(state: GameState, action: Action): GameState {
  switch (action.type) {
    case 'start':
      return startGame(state, action)
    case 'next':
      return advance(state)
    case 'vote':
      return castVote(state, action)
    case 'resolveTie':
      return resolveTie(state, action.playerId)
    case 'guess':
      return submitGuess(state, action.guess)
  }
}

/** Validates the setup and deals the game (phase `setup` → `deal`). */
function startGame(state: GameState, action: StartAction): GameState {
  if (state.phase !== 'setup') {
    throw new Error('A game can only be started from the setup phase')
  }
  validateSetup(action.playerCount, action.undercoverCount, action.mrWhite)

  const { pair, side, players } = deal(
    action.pairs,
    {
      playerCount: action.playerCount,
      undercoverCount: action.undercoverCount,
      mrWhite: action.mrWhite,
    },
    action.seed,
  )

  return {
    ...createInitialState(),
    phase: 'deal',
    players,
    pair,
    side,
    round: 1,
  }
}

/**
 * Maximum number of Undercovers for which a setup still has at least
 * 2 civilians: `n - 2`, or `n - 3` with Mr. White.
 *
 * The UI uses this to cap the Undercover input (issue #3); `validateSetup`
 * rejects anything above it.
 */
export function maxUndercovers(playerCount: number, mrWhite: boolean): number {
  return playerCount - 2 - (mrWhite ? 1 : 0)
}

/**
 * Setup validation:
 * - 3 to 20 players;
 * - at least 1 Undercover;
 * - at least 2 civilians, i.e. Undercovers ∈ `[1, n-2]`, or `[1, n-3]` with
 *   Mr. White (so n = 3 with Mr. White is an invalid setup).
 */
function validateSetup(
  playerCount: number,
  undercoverCount: number,
  mrWhite: boolean,
): void {
  if (!Number.isInteger(playerCount) || playerCount < 3 || playerCount > 20) {
    throw new Error('playerCount must be an integer between 3 and 20')
  }
  if (!Number.isInteger(undercoverCount) || undercoverCount < 1) {
    throw new Error('undercoverCount must be an integer of at least 1')
  }
  const civilians = playerCount - undercoverCount - (mrWhite ? 1 : 0)
  if (civilians < 2) {
    const max = maxUndercovers(playerCount, mrWhite)
    throw new Error(
      `at least 2 civilians are required (got ${civilians}): with ` +
        `${playerCount} players${mrWhite ? ' and Mr. White' : ''}, ` +
        `undercovers must be between 1 and ${max}`,
    )
  }
}

/** Advances pass-through phases, and routes the post-reveal phase. */
function advance(state: GameState): GameState {
  switch (state.phase) {
    case 'deal':
      return { ...state, phase: 'clues' }
    case 'clues':
      return { ...state, phase: 'discussion' }
    case 'discussion':
      return {
        ...state,
        phase: 'vote',
        currentVoter: state.players.find((p) => p.alive)?.id ?? null,
        votes: {},
      }
    case 'reveal':
      return leaveReveal(state)
    default:
      throw new Error(`cannot advance from the '${state.phase}' phase`)
  }
}

/**
 * After the reveal: a decided game ends (Mr. White's guess is skipped);
 * otherwise an eliminated Mr. White is forced to guess; otherwise the next
 * round starts.
 */
function leaveReveal(state: GameState): GameState {
  const victory = checkVictory(state.players)
  if (victory) return endGame(state, victory)

  const eliminated =
    state.eliminatedId === null
      ? undefined
      : state.players.find((p) => p.id === state.eliminatedId)
  if (eliminated?.role === 'mrwhite') {
    return { ...state, phase: 'guess' }
  }
  return nextRound(state)
}

/** Starts the next round (back to `clues`, round counter incremented). */
function nextRound(state: GameState): GameState {
  return {
    ...state,
    phase: 'clues',
    round: state.round + 1,
    currentVoter: null,
    votes: {},
    tiedIds: null,
    eliminatedId: null,
  }
}

/** Ends the game: records the winning team and the per-player scores. */
function endGame(state: GameState, winner: Team): GameState {
  return {
    ...state,
    phase: 'ended',
    winner,
    scores: computeScores(state.players, winner),
    currentVoter: null,
    votes: {},
    tiedIds: null,
    eliminatedId: null,
  }
}

/**
 * Records one sequential vote (one voter at a time) and resolves the voting
 * round once every survivor has voted.
 */
function castVote(state: GameState, action: VoteAction): GameState {
  const { voterId, targetId } = action
  if (state.phase !== 'vote' && state.phase !== 'revote') {
    throw new Error('votes can only be cast during the vote or revote phase')
  }
  const voter = state.players.find((p) => p.id === voterId)
  if (!voter) throw new Error(`unknown voter: ${voterId}`)
  if (!voter.alive) throw new Error('eliminated players cannot vote')
  if (voterId !== state.currentVoter) {
    throw new Error(`it is not player ${voterId}'s turn to vote`)
  }
  if (targetId === voterId) throw new Error('self-voting is not allowed')
  const target = state.players.find((p) => p.id === targetId)
  if (!target) throw new Error(`unknown target: ${targetId}`)
  if (!target.alive) throw new Error('cannot vote for an eliminated player')
  if (state.phase === 'revote' && !state.tiedIds?.includes(targetId)) {
    throw new Error('revote choices must be among the tied players')
  }

  const votes = { ...state.votes, [voterId]: targetId }
  // Players vote in ascending id order; the next voter is the next survivor.
  const nextVoter = state.players.find((p) => p.alive && p.id > voterId)?.id
  if (nextVoter !== undefined) {
    return { ...state, votes, currentVoter: nextVoter }
  }
  return resolveVotingRound({ ...state, votes })
}

/**
 * Resolves a completed voting round: a unique top candidate is eliminated;
 * a tie triggers a revote (from `vote`) or leaves the revote awaiting the
 * manual fallback (from `revote`).
 */
function resolveVotingRound(state: GameState): GameState {
  const tally = tallyVotes(state.votes)
  if (!isTie(tally)) {
    const [eliminatedId] = tally.tiedIds
    if (eliminatedId === undefined) {
      throw new Error('internal error: empty vote tally')
    }
    return eliminate(state, eliminatedId)
  }
  if (state.phase === 'vote') {
    return startRevote(state, tally.tiedIds)
  }
  // The revote tied again: stay in `revote` awaiting the manual fallback.
  return { ...state, tiedIds: tally.tiedIds, votes: {}, currentVoter: null }
}

/**
 * Submits Mr. White's guess. A correct guess (within 1 edit after
 * normalization) wins the game for the infiltrators immediately; an empty,
 * whitespace-only, or wrong guess is an automatic failure and the next round
 * starts. Victory is re-checked after a failed guess as a guard (a no-op in
 * practice, since a failed guess eliminates nobody).
 */
function submitGuess(state: GameState, guess: string): GameState {
  if (state.phase !== 'guess') {
    throw new Error('a guess can only be submitted during the guess phase')
  }
  const { pair, side } = state
  if (!pair || !side) {
    throw new Error('internal error: the guess phase requires a dealt game')
  }
  const civilianWord = side === 'civilian' ? pair.civilian : pair.undercover

  if (isGuessCorrect(guess, civilianWord)) {
    return endGame(state, 'infiltrators')
  }
  const victory = checkVictory(state.players)
  if (victory) return endGame(state, victory)
  return nextRound(state)
}
