<script lang="ts">
  import { createInitialState, transition } from './lib/game/machine'
  import type { Action } from './lib/game/machine'
  import type { GameState, WordPair } from './lib/game/types'
  import frWords from './lib/words/fr.json'
  import SetupScreen from './components/SetupScreen.svelte'
  import DealScreen from './components/DealScreen.svelte'
  import CluesScreen from './components/CluesScreen.svelte'
  import DiscussionScreen from './components/DiscussionScreen.svelte'
  import VoteScreen from './components/VoteScreen.svelte'
  import TiebreakScreen from './components/TiebreakScreen.svelte'
  import RevealScreen from './components/RevealScreen.svelte'
  import GuessScreen from './components/GuessScreen.svelte'
  import EndedScreen from './components/EndedScreen.svelte'

  // The word list is validated at test time (see words/validate.test.ts); the
  // pairs are structurally WordPair, so they feed the `start` action directly.
  const words: readonly WordPair[] = frWords.pairs

  let game = $state<GameState>(createInitialState())

  /** Applies a machine action; every transition is pure and deterministic. */
  function dispatch(action: Action): void {
    game = transition(game, action)
  }

  function start(
    playerCount: number,
    undercoverCount: number,
    mrWhite: boolean,
  ): void {
    dispatch({
      type: 'start',
      playerCount,
      undercoverCount,
      mrWhite,
      pairs: words,
      // Randomness lives only here: a fresh seed per game.
      seed: Math.floor(Math.random() * 2 ** 32),
    })
  }

  function restart(): void {
    game = createInitialState()
  }
</script>

<main>
  {#if game.phase === 'setup'}
    <SetupScreen onstart={start} />
  {:else if game.phase === 'deal'}
    <DealScreen
      players={game.players}
      ondone={() => dispatch({ type: 'next' })}
    />
  {:else if game.phase === 'clues'}
    <CluesScreen
      round={game.round}
      players={game.players}
      oncontinue={() => dispatch({ type: 'next' })}
    />
  {:else if game.phase === 'discussion'}
    <DiscussionScreen
      round={game.round}
      onvote={() => dispatch({ type: 'next' })}
    />
  {:else if game.phase === 'revote' && game.currentVoter === null}
    <TiebreakScreen
      tiedIds={game.tiedIds}
      onresolve={(playerId) => dispatch({ type: 'resolveTie', playerId })}
    />
  {:else if game.phase === 'vote' || game.phase === 'revote'}
    <VoteScreen
      round={game.round}
      players={game.players}
      currentVoter={game.currentVoter ?? -1}
      tiedIds={game.tiedIds}
      onvote={(targetId) => {
        const voterId = game.currentVoter
        if (voterId === null) return
        dispatch({ type: 'vote', voterId, targetId })
      }}
    />
  {:else if game.phase === 'reveal'}
    <RevealScreen
      game={game}
      oncontinue={() => dispatch({ type: 'next' })}
    />
  {:else if game.phase === 'guess'}
    <GuessScreen onguess={(guess) => dispatch({ type: 'guess', guess })} />
  {:else if game.phase === 'ended'}
    <EndedScreen game={game} onrestart={restart} />
  {/if}
</main>