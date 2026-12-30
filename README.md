# Undercover

> PWA du jeu de déduction sociale et de mots **Undercover** — trouvez l'Undercover
> avant qu'il ne vous trouve.

🎮 [Jouer en ligne](https://leszczitom.github.io/undercover/) *(lien actif une fois
le déploiement GitHub Pages en place)*

## Le jeu

Undercover se joue à 3–20 joueurs avec **un seul téléphone qui circule**. Chaque
joueur reçoit un mot secret : la majorité (**les Civils**) partage le même mot,
l'**Undercover** reçoit une variante subtilement différente, et **M. White** ne
reçoit aucun mot. Chacun donne un court indice sur son mot, puis le groupe vote
pour éliminer le suspect le plus probable.

### Rôles et objectifs

- **Civils** (majorité) : tout le monde partage le même mot secret. Objectif :
  éliminer tous les Undercovers et M. White. *(2 points)*
- **Undercover** : reçoit un mot légèrement différent. Objectif : se fondre dans
  le groupe et survivre jusqu'au bout. *(10 points)*
- **M. White** : ne reçoit aucun mot. Objectif : survivre jusqu'au bout **ou**
  deviner le mot secret des Civils. *(6 points)*

### Déroulement d'une manche

1. **Mots secrets** — le téléphone circule : chaque joueur voit secrètement son
   mot ou son rôle.
2. **Descriptions** — à tour de rôle, chaque joueur survivant donne un mot ou une
   courte phrase décrivant son mot, sans le dire directement. M. White improvise.
3. **Discussion** — qui a l'air flou ou suspect ?
4. **Vote d'élimination** — les survivants éliminent un suspect et révèlent son
   rôle. Si M. White est éliminé, il a une dernière chance de deviner le mot des
   Civils pour gagner instantanément.

### Victoire et égalités

- Les **Civils** gagnent quand tous les Undercovers et M. White sont éliminés.
- Les **infiltrés** gagnent s'il ne reste qu'un seul Civil (variante custom :
  quand les infiltrés atteignent le nombre de Civils).
- **Égalités au vote** : l'application propose un re-vote parmi les ex-aequo
  (éventuellement après une clue supplémentaire chacun), avec à la demande une
  résolution manuelle (pierre-feuille-ciseaux, saisie par l'hôte).

## Technique

- **PWA installable** : manifest + service worker, fonctionne hors-ligne une fois
  chargée — idéal car le jeu ne nécessite aucune connexion.
- **Vite + Svelte 5 + TypeScript** (strict), testé avec Vitest.
- **Aucun backend** : site 100 % statique, hébergé sur GitHub Pages et déployé
  automatiquement par GitHub Actions.
- Logique de jeu (distribution des rôles, votes, scores) isolée dans
  `src/lib/game/` et couverte par tests.

## Développement local

```bash
npm install
npm run dev       # serveur de développement
npm run build     # build de production dans dist/
npm run preview   # prévisualiser le build
npm run test      # tests Vitest
npm run lint      # ESLint
npm run check     # svelte-check + tsc
npm run format    # Prettier
```

## Gestion du projet

La gestion se fait entièrement sur [GitHub](https://github.com/LeszczyTom/undercover) :

- **Issues** pour suivi et contributions.
- **Board** : Backlog / In progress / Done.
- **Labels** : `bug`, `enhancement`, `game-logic`, `ui`, `words`, `docs`.

## Contribuer

Les bienvenues ! En particulier :

- **Nouveaux mots de jeu** : ouvrez une issue label `words` avec vos paires
  (mot Civil / mot Undercover / catégorie).
- **Bug ou suggestion** : une issue avec le label adapté suffit.

## Licence

MIT — voir le fichier [LICENSE](LICENSE).