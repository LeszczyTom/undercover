/**
 * Pure game types for the Undercover logic (`src/lib/game`).
 *
 * No Svelte imports, no DOM access. Player identity is a numeric index
 * (`0..n-1`); player names are an UI concern (issue #3).
 */

/** Phases of the game state machine. */
export type Phase =
  | 'setup'
  | 'deal'
  | 'clues'
  | 'discussion'
  | 'vote'
  | 'revote'
  | 'reveal'
  | 'guess'
  | 'ended'

/** A player's secret role. */
export type Role = 'civilian' | 'undercover' | 'mrwhite'

/** The two competing teams. Mr. White belongs to the infiltrators team. */
export type Team = 'civilians' | 'infiltrators'

/** Which word of a drawn pair the civilian team receives; the undercover
 * team receives the other one. Drawn randomly at deal time. */
export type Side = 'civilian' | 'undercover'

/** A secret word pair, as stored in `src/lib/words/fr.json` (issue #4). */
export type WordPair = {
  civilian: string
  undercover: string
  category: string
}

/** A player. `word` is undefined for Mr. White (he gets no word). */
export type Player = {
  /** Numeric index in `0..n-1`. */
  id: number
  role: Role
  word?: string
  alive: boolean
}

/**
 * Immutable game state. Transitions are pure `(state, action) => newState`
 * (see `machine.ts`); randomness exists only at deal time.
 */
export type GameState = {
  phase: Phase
  /** Players in id order (`0..n-1`); empty before the first deal. */
  players: readonly Player[]
  /** Drawn word pair; null until the game starts. */
  pair: WordPair | null
  /** Which side of the pair the civilians hold; null until the game starts. */
  side: Side | null
  /** Current round number; starts at 1 once dealt. */
  round: number
  /** Player currently voting (during `vote`/`revote`), else null. */
  currentVoter: number | null
  /** Votes cast so far this voting round: voter id -> target id. */
  votes: Readonly<Record<number, number>>
  /** Players tied at the top of the last tally; null outside `revote`. */
  tiedIds: readonly number[] | null
  /** Id of the player just eliminated (during `reveal`/`guess`), else null. */
  eliminatedId: number | null
  /** Winning team; null until the game ends. */
  winner: Team | null
  /** Per-player scores (indexed by player id); null until the game ends. */
  scores: readonly number[] | null
}