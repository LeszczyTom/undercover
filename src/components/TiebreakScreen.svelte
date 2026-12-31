<script lang="ts">
  import { playerName } from '../lib/ui'

  let {
    tiedIds,
    onresolve,
  }: {
    /** Tied ids awaiting the manual fallback (never null here: App guards it). */
    tiedIds: readonly number[] | null
    onresolve: (playerId: number) => void
  } = $props()

  const tied = $derived(tiedIds ?? [])
</script>

<div class="screen">
  <h2>Égalité persistante</h2>

  {#if tied.length > 0}
    <p>
      Le vote de renvoi a de nouveau donné une égalité entre :
      <strong>{tied.map((id) => playerName(id)).join(', ')}</strong>.
    </p>
    <p>
      Réglez le débat (par pierre-feuille-ciseaux, par exemple), puis éliminez
      le joueur choisi :
    </p>
    <ul class="choices">
      {#each tied as id (id)}
        <li>
          <button type="button" onclick={() => onresolve(id)}>
            Éliminer {playerName(id)}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</div>