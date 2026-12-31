<script lang="ts">
  import type { Player } from '../lib/game/types'
  import { playerName } from '../lib/ui'

  let {
    round,
    players,
    oncontinue,
  }: {
    round: number
    players: readonly Player[]
    oncontinue: () => void
  } = $props()

  const alive = $derived(players.filter((player) => player.alive))
</script>

<div class="screen">
  <h2>Manche {round} — Indices</h2>
  <p>
    Chaque joueur survivant donne <strong>un indice court</strong> sur son mot,
    sans jamais le dire.
  </p>
  <ul class="players">
    {#each alive as player (player.id)}
      <li>{playerName(player.id)}</li>
    {/each}
  </ul>
  <button type="button" onclick={oncontinue}>Passer à la discussion</button>
</div>