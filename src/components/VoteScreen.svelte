<script lang="ts">
  import type { Player } from '../lib/game/types'
  import { playerName } from '../lib/ui'

  let {
    round,
    players,
    currentVoter,
    tiedIds,
    onvote,
  }: {
    round: number
    players: readonly Player[]
    /** Id of the player currently voting (never null here: App guards it). */
    currentVoter: number
    /** Tied ids during a revote; null during a regular vote. */
    tiedIds: readonly number[] | null
    onvote: (targetId: number) => void
  } = $props()

  const isRevote = $derived(tiedIds !== null)

  const voter = $derived(
    players.find((player) => player.id === currentVoter),
  )

  // Candidates: survivors other than the voter. A revote is restricted to the
  // tied players (the machine rejects anything else).
  const candidates = $derived(
    players.filter(
      (player) =>
        player.alive &&
        player.id !== currentVoter &&
        (tiedIds === null || tiedIds.includes(player.id)),
    ),
  )

  let showBallot = $state(false)
  let selected = $state<number | null>(null)

  // Svelte 5 has no `key` prop: this instance persists across voters, so the
  // ballot must be reset whenever the voter changes. `$effect.pre` runs before
  // the DOM update, so the next voter never sees the previous ballot. Reading
  // `currentVoter` registers it as the effect's only dependency.
  $effect.pre(() => {
    void currentVoter
    showBallot = false
    selected = null
  })

  function submit(): void {
    if (selected === null) return
    onvote(selected)
  }
</script>

<div class="screen">
  <h2>
    Manche {round} — {isRevote ? 'Nouveau vote' : 'Vote'}
  </h2>

  {#if isRevote && tiedIds}
    <p class="banner">
      Égalité entre : {tiedIds.map((id) => playerName(id)).join(', ')}. Le vote
      est restreint à ces joueurs.
    </p>
  {/if}

  {#if voter}
    <p>
      Au tour de <strong>{playerName(voter.id)}</strong> de voter.
    </p>
  {/if}

  {#if !showBallot}
    <button type="button" onclick={() => (showBallot = true)}>
      Ouvrir le bulletin
    </button>
    <p class="hint">
      Ne montre l'écran qu'à cette joueuse ou à ce joueur.
    </p>
  {:else}
    <p>Pour qui votes-tu&nbsp;?</p>
    <ul class="choices">
      {#each candidates as candidate (candidate.id)}
        <li>
          <label>
            <input
              type="radio"
              name="target"
              checked={selected === candidate.id}
              onchange={() => (selected = candidate.id)}
            />
            {playerName(candidate.id)}
          </label>
        </li>
      {/each}
    </ul>
    <button type="button" disabled={selected === null} onclick={submit}>
      Valider le vote
    </button>
  {/if}
</div>