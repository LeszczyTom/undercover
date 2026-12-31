/**
 * Small UI helpers shared across screens: display names and French labels.
 *
 * Player identity is a numeric id in the game logic (see
 * `src/lib/game/types`); names are purely an UI concern (issue #3).
 * Pure functions: no Svelte imports, no DOM access.
 */

import type { Role, Team } from './game/types'

/** Display name of a player: players are numbered from 1. */
export function playerName(id: number): string {
  return `Joueur ${id + 1}`
}

/** French label of a role, as shown to the players. */
export function roleLabel(role: Role): string {
  switch (role) {
    case 'civilian':
      return 'Civil'
    case 'undercover':
      return 'Undercover'
    case 'mrwhite':
      return 'Mr. White'
  }
}

/** French label of a team, article included, for victory banners. */
export function teamLabel(team: Team): string {
  return team === 'civilians' ? 'des civils' : 'des infiltrateurs'
}
