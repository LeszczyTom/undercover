<script lang="ts">
  import type { GameState } from '../lib/game/types'
  import { playerName, roleLabel, teamLabel } from '../lib/ui'

  let {
    game,
    onrestart,
  }: {
    game: GameState
    onrestart: () => void
  } = $props()
</script>

<div class="screen">
  {#if game.winner}
    <h2>Victoire {teamLabel(game.winner)} !</h2>
  {/if}

  {#if game.scores}
    <table>
      <thead>
        <tr>
          <th>Joueur</th>
          <th>Rôle</th>
          <th>Points</th>
        </tr>
      </thead>
      <tbody>
        {#each game.players as player (player.id)}
          <tr>
            <td>{playerName(player.id)}</td>
            <td>{roleLabel(player.role)}</td>
            <td>{game.scores[player.id]}</td>
          </tr>
        {/each}
      </tbody>
    </table>
  {/if}

  <button type="button" onclick={onrestart}>Rejouer</button>
</div>