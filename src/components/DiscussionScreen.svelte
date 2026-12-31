<script lang="ts">
  let {
    round,
    onvote,
  }: {
    round: number
    onvote: () => void
  } = $props()
</script>

<div class="screen">
  <h2>Manche {round} — Discussion</h2>
  <p>
    La discussion est libre : accusez, défendez-vous, bluffez. À la fin, c'est
    au vote de trancher.
  </p>
  <button type="button" onclick={onvote}>Passer au vote</button>
</div>