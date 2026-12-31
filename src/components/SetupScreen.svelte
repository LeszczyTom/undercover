<script lang="ts">
  import { suggestedUndercovers } from '../lib/game/deal'
  import { maxUndercovers } from '../lib/game/machine'

  let {
    onstart,
  }: {
    onstart: (
      playerCount: number,
      undercoverCount: number,
      mrWhite: boolean,
    ) => void
  } = $props()

  const MIN_PLAYERS = 3
  const MAX_PLAYERS = 20

  let playerCount = $state(7)
  let undercoverCount = $state(suggestedUndercovers(7))
  let mrWhite = $state(false)
  let undercoverTouched = $state(false)

  const validPlayers = $derived(
    Number.isInteger(playerCount) &&
      playerCount >= MIN_PLAYERS &&
      playerCount <= MAX_PLAYERS,
  )
  const maxUndercover = $derived(
    validPlayers ? maxUndercovers(playerCount, mrWhite) : 0,
  )

  // Follows the suggested count until the host adjusts it manually, then
  // only clamps it back into the valid range when the setup changes.
  $effect(() => {
    if (!validPlayers) return
    if (!undercoverTouched) {
      undercoverCount = suggestedUndercovers(playerCount)
    }
    if (undercoverCount > maxUndercover) {
      undercoverCount = maxUndercover
    }
  })

  const civilianCount = $derived(
    playerCount - undercoverCount - (mrWhite ? 1 : 0),
  )

  function setupProblem(): string | null {
    if (!validPlayers) {
      return `Le nombre de joueurs doit être entre ${MIN_PLAYERS} et ${MAX_PLAYERS}.`
    }
    if (maxUndercover < 1) {
      return 'Avec Mr. White, il faut au moins 4 joueurs (2 civils + 1 undercover).'
    }
    if (!Number.isInteger(undercoverCount) || undercoverCount < 1) {
      return 'Il faut au moins 1 undercover.'
    }
    if (undercoverCount > maxUndercover) {
      return `Trop d'Undercovers : il faut au moins 2 civils (maximum ${maxUndercover} avec ${playerCount} joueurs${mrWhite ? ' et Mr. White' : ''}).`
    }
    return null
  }

  const problem = $derived(setupProblem())

  function submit(): void {
    if (problem !== null) return
    onstart(playerCount, undercoverCount, mrWhite)
  }
</script>

<div class="screen">
  <h1>Undercover</h1>
  <p class="tagline">
    Le jeu de déduction sociale : trouvez l'Undercover avant qu'il ne gagne.
  </p>

  <form
    onsubmit={(event) => {
      event.preventDefault()
      submit()
    }}
  >
    <label>
      Nombre de joueurs
      <input
        type="number"
        min={MIN_PLAYERS}
        max={MAX_PLAYERS}
        step="1"
        value={playerCount}
        oninput={(event) =>
          (playerCount = event.currentTarget.valueAsNumber)}
      />
    </label>

    <label>
      Nombre d'Undercovers
      <input
        type="number"
        min="1"
        max={maxUndercover}
        step="1"
        value={undercoverCount}
        oninput={(event) => {
          undercoverTouched = true
          undercoverCount = event.currentTarget.valueAsNumber
        }}
      />
      <span class="hint">
        Suggéré automatiquement selon le nombre de joueurs — ajustable.
      </span>
    </label>

    <label class="check">
      <input type="checkbox" bind:checked={mrWhite} />
      <span>Mr. White (pas de mot, doit deviner le mot des civils)</span>
    </label>

    {#if validPlayers && Number.isInteger(undercoverCount)}
      <p class="summary">
        {playerCount} joueur(s) · {undercoverCount} undercover(s) ·
        {civilianCount} civil(s){mrWhite ? ' · 1 Mr. White' : ''}
      </p>
    {/if}

    {#if problem}
      <p class="error" role="alert">{problem}</p>
    {/if}

    <button type="submit" disabled={problem !== null}>
      Commencer la partie
    </button>
  </form>
</div>