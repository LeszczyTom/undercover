<script lang="ts">
  import type { Player } from '../lib/game/types'
  import { playerName, roleLabel } from '../lib/ui'

  let {
    players,
    ondone,
  }: {
    players: readonly Player[]
    ondone: () => void
  } = $props()

  let index = $state(0)
  let revealed = $state(false)

  const current = $derived(players[index])
  const isLast = $derived(index === players.length - 1)

  function next(): void {
    if (isLast) {
      ondone()
      return
    }
    index += 1
    revealed = false
  }
</script>

<div class="screen">
  <h2>Distribution des rôles</h2>
  {#if current}
    <p class="pass">
      Donner le téléphone à <strong>{playerName(current.id)}</strong>
    </p>
    {#if !revealed}
      <button type="button" onclick={() => (revealed = true)}>
        Révéler mon rôle
      </button>
      <p class="hint">Assure-toi que personne d'autre ne regarde.</p>
    {:else}
      <p>Tu es <strong>{roleLabel(current.role)}</strong></p>
      {#if current.word}
        <p class="word">Ton mot : <strong>{current.word}</strong></p>
        {#if current.role === 'undercover'}
          <p class="hint">
            Attention : ton mot est différent de celui des civils. Bluffe !
          </p>
        {/if}
      {:else}
        <p class="hint">
          Tu n'as pas de mot : écoute les indices et improvise !
        </p>
      {/if}
      <button type="button" onclick={next}>
        {isLast ? 'Terminer la distribution' : 'Mémorisé — joueur suivant'}
      </button>
    {/if}
  {/if}
</div>