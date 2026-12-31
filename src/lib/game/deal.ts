/**
 * Dealing: word pair drawing, side selection, and role assignment.
 *
 * All randomness in the game is concentrated here. Everything downstream
 * (votes, guesses, manual fallbacks) is deterministic.
 */

import { createRng } from './random'
import type { Player, Role, Side, WordPair } from './types'

/** Configuration needed to deal a game. */
export type DealConfig = {
  playerCount: number
  undercoverCount: number
  mrWhite: boolean
}

/** Result of a deal: the drawn pair, the civilian side, and the dealt players. */
export type DealResult = {
  pair: WordPair
  side: Side
  players: readonly Player[]
}

/**
 * Suggested number of Undercovers for a given player count:
 * `max(1, floor(n / 4))`. The host may adjust it (issue #3).
 */
export function suggestedUndercovers(n: number): number {
  return Math.max(1, Math.floor(n / 4))
}

/**
 * Draws one word pair from the list, deterministically from a numeric seed.
 * Pure and standalone — `deal` draws its pair the same way.
 *
 * @throws if the pair list is empty.
 */
export function drawPair(pairs: readonly WordPair[], seed: number): WordPair {
  if (pairs.length === 0) {
    throw new Error('Cannot draw a word pair: the word list is empty')
  }
  const rng = createRng(seed)
  return pairs[Math.floor(rng() * pairs.length)]
}

/**
 * Deals a whole game from a single seed: pair, side, and roles.
 *
 * The same `(pairs, config, seed)` always produces the same result.
 * Assumes the setup has already been validated by `machine.ts`.
 */
export function deal(
  pairs: readonly WordPair[],
  config: DealConfig,
  seed: number,
): DealResult {
  if (pairs.length === 0) {
    throw new Error('Cannot deal: the word list is empty')
  }
  const { playerCount, undercoverCount, mrWhite } = config
  const rng = createRng(seed)

  // Pair, then side, then role assignment — all from the one seed.
  const pair = pairs[Math.floor(rng() * pairs.length)]
  const side: Side = rng() < 0.5 ? 'civilian' : 'undercover'

  // Fisher-Yates shuffle of player ids.
  const ids = Array.from({ length: playerCount }, (_, i) => i)
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }

  const roles: Role[] = Array.from({ length: playerCount }, () => 'civilian')
  for (let i = 0; i < undercoverCount; i++) roles[ids[i]] = 'undercover'
  if (mrWhite) roles[ids[undercoverCount]] = 'mrwhite'

  const civilianWord = side === 'civilian' ? pair.civilian : pair.undercover
  const undercoverWord = side === 'civilian' ? pair.undercover : pair.civilian

  // Players are ordered by id (0..n-1) so scores can be indexed by player id.
  const players: Player[] = Array.from({ length: playerCount }, (_, id) => ({
    id,
    role: roles[id],
    word:
      roles[id] === 'mrwhite'
        ? undefined
        : roles[id] === 'civilian'
          ? civilianWord
          : undercoverWord,
    alive: true,
  }))

  return { pair, side, players }
}