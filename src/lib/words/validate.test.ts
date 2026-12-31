import { describe, expect, it } from 'vitest'

import seed from './fr.json'
import { validateWordFile } from './validate'
import type { WordFileValidation } from './validate'

function pair(
  civilian: string,
  undercover: string,
  category: string = 'Animaux',
): Record<string, unknown> {
  return { civilian, undercover, category }
}

/** A minimal valid word file; tests override fields to craft bad inputs. */
function file(
  pairs: unknown[] = [pair('Pomme', 'Poire')],
): Record<string, unknown> {
  return { version: 1, language: 'fr', pairs }
}

/** Asserts the result is a failure carrying an issue at `path`. */
function expectIssueAt(result: WordFileValidation, path: string): void {
  expect(result.ok).toBe(false)
  if (!result.ok) {
    expect(result.issues.some((issue) => issue.path === path)).toBe(true)
  }
}

describe('validateWordFile', () => {
  it('accepts a well-formed file', () => {
    expect(validateWordFile(file())).toEqual({ ok: true })
  })

  it('rejects a non-object root', () => {
    for (const bad of [null, undefined, 42, 'fr.json', []]) {
      expectIssueAt(validateWordFile(bad), '(root)')
    }
  })

  it('requires version to be an integer >= 1', () => {
    for (const version of [0, -1, 1.5, '1', null, undefined]) {
      expectIssueAt(validateWordFile({ ...file(), version }), 'version')
    }
    expect(validateWordFile({ ...file(), version: 2 })).toEqual({ ok: true })
  })

  it('requires language to be a non-empty string', () => {
    for (const language of ['', '   ', 42, null, undefined]) {
      expectIssueAt(validateWordFile({ ...file(), language }), 'language')
    }
  })

  it('requires pairs to be a non-empty array', () => {
    expectIssueAt(validateWordFile({ ...file(), pairs: 'nope' }), 'pairs')
    expectIssueAt(validateWordFile({ ...file(), pairs: null }), 'pairs')
    expectIssueAt(validateWordFile(file([])), 'pairs')
  })

  it('rejects a pair that is not an object', () => {
    for (const bad of [null, 'Pomme', 42]) {
      expectIssueAt(validateWordFile(file([bad])), 'pairs[0]')
    }
  })

  it('rejects empty or blank civilian, undercover and category', () => {
    expectIssueAt(
      validateWordFile(
        file([{ civilian: '', undercover: 'Poire', category: 'Fruits' }]),
      ),
      'pairs[0].civilian',
    )
    expectIssueAt(
      validateWordFile(
        file([{ civilian: '   ', undercover: 'Poire', category: 'Fruits' }]),
      ),
      'pairs[0].civilian',
    )
    expectIssueAt(
      validateWordFile(
        file([{ civilian: 'Pomme', undercover: '', category: 'Fruits' }]),
      ),
      'pairs[0].undercover',
    )
    expectIssueAt(
      validateWordFile(
        file([{ civilian: 'Pomme', undercover: 'Poire', category: ' ' }]),
      ),
      'pairs[0].category',
    )
    expectIssueAt(validateWordFile(file([{}])), 'pairs[0].civilian')
    expectIssueAt(validateWordFile(file([{}])), 'pairs[0].undercover')
    expectIssueAt(validateWordFile(file([{}])), 'pairs[0].category')
  })

  it('rejects civilian === undercover ignoring case and whitespace', () => {
    expectIssueAt(validateWordFile(file([pair('Pomme', 'pomme')])), 'pairs[0]')
    expectIssueAt(
      validateWordFile(file([pair('  POMME  ', 'Pomme')])),
      'pairs[0]',
    )
  })

  it('rejects a duplicate civilian word, even across case and whitespace', () => {
    const pairs = [pair('Pomme', 'Poire'), pair('pomme ', 'Banane')]
    const result = validateWordFile(file(pairs))
    expectIssueAt(result, 'pairs[1].civilian')
    if (!result.ok) {
      // The duplicate message points back at the pair that used it first.
      const duplicate = result.issues.find(
        (issue) => issue.path === 'pairs[1].civilian',
      )
      expect(duplicate?.message).toContain('pairs[0]')
    }
  })

  it('collects issues from several bad pairs', () => {
    const pairs = [pair('Pomme', 'Poire', ''), pair('', 'Banane', 'Fruits')]
    const result = validateWordFile(file(pairs))
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.issues.map((issue) => issue.path)).toEqual([
        'pairs[0].category',
        'pairs[1].civilian',
      ])
    }
  })
})

describe('fr.json seed', () => {
  it('passes validation', () => {
    // This is the build/test-time gate: an invalid seed fails the suite.
    expect(validateWordFile(seed)).toEqual({ ok: true })
  })

  it('has the expected file shape', () => {
    expect(seed.language).toBe('fr')
    expect(seed.version).toBeGreaterThanOrEqual(1)
    expect(seed.pairs.length).toBeGreaterThan(0)
  })
})
