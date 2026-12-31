<script lang="ts">
  import type { GameState } from '../lib/game/types'
  import { playerName, roleLabel } from '../lib/ui'

  let {
    game,
    oncontinue,
  }: {
    game: GameState
    oncontinue: () => void
  } = $props()

  const eliminated = $derived(
    game.eliminatedId === null
      ? undefined
      : game.players.find((player) => player.id === game.eliminatedId),
  )
</script>

<div class="screen">
  {#if eliminated}
    <h2>{playerName(eliminated.id)} est éliminé !</h2>
    <p>
      Son rôle : <strong>{roleLabel(eliminated.role)}</strong>
    </p>
    <button type="button" onclick={oncontinue}>Continuer</button>
  {/if}
</div>