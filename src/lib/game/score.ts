/**
 * Scoring: the winning team scores its roles' points, eliminated members
 * included. Scores are per-game only — no persistence.
 */

import type { Player, Role, Team } from './types'

/** Points per role, scored by the winning team. */
export const ROLE_POINTS: Readonly<Record<Role, number>> = {
  civilian: 2,
  undercover: 10,
  mrwhite: 6,
}

/** Maps a role to its team. Mr. White belongs to the infiltrators. */
export function teamOf(role: Role): Team {
  return role === 'civilian' ? 'civilians' : 'infiltrators'
}

/**
 * Computes per-player scores for a finished game.
 *
 * Members of the winning team score their role's points — including players
 * who were eliminated earlier (Mr. White scores 6 even if eliminated before
 * the end). Losers score 0. The returned array is indexed by player id.
 */
export function computeScores(
  players: readonly Player[],
  winner: Team,
): readonly number[] {
  const scores: number[] = Array.from({ length: players.length }, () => 0)
  for (const p of players) {
    scores[p.id] = teamOf(p.role) === winner ? ROLE_POINTS[p.role] : 0
  }
  return scores
}