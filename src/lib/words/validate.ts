/**
 * Strict validation for the secret word seed file (`src/lib/words/fr.json`).
 *
 * Build/test-time gate only: an invalid seed must fail the test suite (CI
 * runs tests before deploying), never crash the game. Nothing here is called
 * during play, and validation never throws — malformed input is reported as
 * issues so tests and tooling stay in control.
 *
 * Pure TypeScript: no Svelte imports, no DOM access.
 */

import type { WordPair } from '../game/types'

/** Shape of a word seed file, as stored in `src/lib/words/fr.json`. */
export type WordFile = {
  version: number
  language: string
  pairs: readonly WordPair[]
}

/** One validation problem, pointing at the offending value in the file. */
export type WordFileIssue = {
  /** Path of the offending value, e.g. `version` or `pairs[2].civilian`. */
  path: string
  /** What is wrong (dev-facing message). */
  message: string
}

/** Result of validating a word file: either ok, or the list of issues. */
export type WordFileValidation =
  { ok: true } | { ok: false; issues: WordFileIssue[] }

/** Normalizes a word for comparison: trim + case-insensitive. */
function normalize(word: string): string {
  return word.trim().toLowerCase()
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

/**
 * Validates one word pair, appending any problems to `issues`.
 *
 * `seenCivilianWords` maps a normalized civilian word to the path of the pair
 * that first used it, so duplicates can be reported across the whole file.
 */
function validatePair(
  pair: unknown,
  path: string,
  seenCivilianWords: Map<string, string>,
  issues: WordFileIssue[],
): void {
  if (!isPlainObject(pair)) {
    issues.push({
      path,
      message:
        'must be an object with civilian, undercover and category fields',
    })
    return
  }

  const { civilian, undercover, category } = pair

  if (!isNonEmptyString(civilian)) {
    issues.push({
      path: `${path}.civilian`,
      message: 'must be a non-empty string',
    })
  }
  if (!isNonEmptyString(undercover)) {
    issues.push({
      path: `${path}.undercover`,
      message: 'must be a non-empty string',
    })
  }
  if (!isNonEmptyString(category)) {
    issues.push({
      path: `${path}.category`,
      message: 'must be a non-empty string',
    })
  }

  if (isNonEmptyString(civilian) && isNonEmptyString(undercover)) {
    const civilianKey = normalize(civilian)
    if (civilianKey === normalize(undercover)) {
      issues.push({
        path,
        message: `civilian and undercover must differ after normalization (both normalize to "${civilianKey}")`,
      })
    }
    const firstUse = seenCivilianWords.get(civilianKey)
    if (firstUse === undefined) {
      seenCivilianWords.set(civilianKey, path)
    } else {
      issues.push({
        path: `${path}.civilian`,
        message: `duplicate civilian word "${civilian.trim()}" (already used in ${firstUse})`,
      })
    }
  }
}

/**
 * Validates a whole word seed file: file shape (version, language, pairs) and
 * every pair (non-empty fields, civilian ≠ undercover after normalization,
 * unique civilian word, non-empty category).
 *
 * Returns `{ ok: true }` or every issue found — never throws.
 */
export function validateWordFile(data: unknown): WordFileValidation {
  const issues: WordFileIssue[] = []

  if (!isPlainObject(data)) {
    return {
      ok: false,
      issues: [
        { path: '(root)', message: 'the word file must be a JSON object' },
      ],
    }
  }

  const { version, language, pairs } = data

  if (
    typeof version !== 'number' ||
    !Number.isInteger(version) ||
    version < 1
  ) {
    issues.push({ path: 'version', message: 'must be an integer >= 1' })
  }
  if (!isNonEmptyString(language)) {
    issues.push({ path: 'language', message: 'must be a non-empty string' })
  }

  if (!Array.isArray(pairs)) {
    issues.push({ path: 'pairs', message: 'must be an array of word pairs' })
    return { ok: false, issues }
  }
  const pairList: readonly unknown[] = pairs
  if (pairList.length === 0) {
    issues.push({
      path: 'pairs',
      message: 'must contain at least one word pair',
    })
  }

  const seenCivilianWords = new Map<string, string>()
  pairList.forEach((pair, index) => {
    validatePair(pair, `pairs[${index}]`, seenCivilianWords, issues)
  })

  return issues.length === 0 ? { ok: true } : { ok: false, issues }
}
