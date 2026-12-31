/**
 * Victory conditions and Mr. White's guess checking.
 *
 * Pure functions only. Guess tolerance uses a restricted Damerau-Levenshtein
 * (optimal string alignment): with the threshold fixed at 1 edit, the optimal
 * chain alignment is sufficient — no need for unrestricted DL edit reuse.
 */

import type { Player, Team } from './types'

/**
 * Checks whether the game is decided.
 *
 * - Civilians win when every Undercover and Mr. White is eliminated.
 * - Infiltrators win when at most 1 civilian remains.
 *
 * There is no draw state: the two conditions cannot hold at the same time,
 * because reaching "1 civilian + no infiltrator alive" would require
 * eliminating an infiltrator from a "1 civilian + 1 infiltrator" state — which
 * is already an infiltrators victory. So checking order never matters.
 *
 * @returns the winning team, or `null` while the game is undecided.
 */
export function checkVictory(players: readonly Player[]): Team | null {
  const alive = players.filter((p) => p.alive)
  const infiltratorsAlive = alive.some(
    (p) => p.role === 'undercover' || p.role === 'mrwhite',
  )
  if (!infiltratorsAlive) return 'civilians'
  const aliveCivilians = alive.filter((p) => p.role === 'civilian').length
  if (aliveCivilians <= 1) return 'infiltrators'
  return null
}

/**
 * Normalizes a guess (or a word) for comparison: trim, lowercase, and strip
 * accents via NFD decomposition.
 *
 * Documented limitation: NFD does not decompose œ/æ ligatures — they pass
 * through unchanged.
 */
export function normalizeGuess(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
}

/**
 * Restricted Damerau-Levenshtein distance (optimal string alignment):
 * insertions, deletions, substitutions, and transpositions of adjacent
 * characters, each costing 1.
 */
export function damerauLevenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  // dp[i][j] = distance between a[:i] and b[:j].
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    Array.from({ length: n + 1 }, () => 0),
  )
  for (let i = 0; i <= m; i++) dp[i][0] = i
  for (let j = 0; j <= n; j++) dp[0][j] = j

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      let best = Math.min(
        dp[i - 1][j] + 1, // deletion
        dp[i][j - 1] + 1, // insertion
        dp[i - 1][j - 1] + cost, // substitution
      )
      if (
        i > 1 &&
        j > 1 &&
        a[i - 1] === b[j - 2] &&
        a[i - 2] === b[j - 1]
      ) {
        best = Math.min(best, dp[i - 2][j - 2] + 1) // transposition
      }
      dp[i][j] = best
    }
  }
  return dp[m][n]
}

/**
 * Checks Mr. White's guess against the civilians' word.
 *
 * An empty or whitespace-only guess is an automatic failure, whatever the
 * target word is. Otherwise the guess must be within 1 edit (after
 * normalization) of the target.
 */
export function isGuessCorrect(guess: string, targetWord: string): boolean {
  const normalized = normalizeGuess(guess)
  if (normalized === '') return false
  return damerauLevenshtein(normalized, normalizeGuess(targetWord)) <= 1
}