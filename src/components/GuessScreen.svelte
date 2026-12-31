<script lang="ts">
  let {
    onguess,
  }: {
    onguess: (guess: string) => void
  } = $props()

  let guess = $state('')

  function submit(): void {
    if (guess.trim() === '') return
    onguess(guess)
  }
</script>

<div class="screen">
  <h2>Mr. White devine !</h2>
  <p>
    Mr. White a été éliminé mais tente sa chance : s'il devine le mot secret
    des civils, les infiltrateurs gagnent immédiatement. Sinon, la partie
    continue.
  </p>
  <label>
    Mot deviné
    <input
      type="text"
      value={guess}
      oninput={(event) => (guess = event.currentTarget.value)}
      placeholder="Le mot des civils…"
      autocomplete="off"
    />
  </label>
  <button type="button" disabled={guess.trim() === ''} onclick={submit}>
    Deviner
  </button>
</div>