# AGENTS.md

Guidance for AI agents working on this repository.

## Project

Undercover is a French-language PWA of the social deduction word game *Undercover*
(3–20 players, played by passing a single phone around). It is a fully static site
hosted on Cloudflare Pages — no backend, no database, no network calls at runtime.
Project management (issues, labels, board) happens on GitHub.

- Repo: `LeszczyTom/undercover`, default branch `main`, direct pushes allowed (no branch protection)
- Live site: https://undercover.pages.dev
- App language: **French**. This file: English. README: French.

## Stack

- Vite + Svelte 5 + TypeScript (strict)
- ESLint + Prettier for lint and formatting
- Vitest for unit tests — **required** for everything under `src/lib/game`
- Manual PWA: `public/manifest.webmanifest` + `public/sw.js`, registered from
  `src/main.ts` in production only. No PWA plugin — keep it that way unless
  requirements change.
- Vite `base` is `/` — Cloudflare Pages serves the site at the domain root.
  Never hardcode absolute asset paths; use `import.meta.env.BASE_URL`.

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Dev server |
| `npm run build` | Production build into `dist/` |
| `npm run preview` | Preview the production build |
| `npm run check` | `svelte-check` + `tsc` (type-safety gate) |
| `npm run lint` | ESLint |
| `npm run format` | Prettier write |
| `npm run test` | Vitest run |

CI must run lint + check + test + build before deploying.

## Architecture

- `src/lib/game/` — pure TypeScript game logic: role dealing, vote tallying,
  scoring, win conditions. No Svelte imports, no DOM access. Every exported
  function needs a Vitest test in a colocated `*.test.ts`.
- `src/lib/words/` — secret word data as JSON (`fr.json`), shaped as
  `{ version, language, pairs: [{ civilian, undercover, category }] }`.
  New words arrive through GitHub issues labelled `words`; never invent word
  pairs inline in components.
- `src/components/` — UI components, one per screen/phase. Keep them thin.
- `src/App.svelte` — orchestrates the phase state machine below.

## Game state machine

`setup → deal → clues → discussion → vote → reveal → (guess) → ended`

1. `setup` — enter players (3–20); Undercover count auto-suggested from the
   player count but manually adjustable; Mr. White toggle.
2. `deal` — pass-the-phone secret reveal of each player's role and word.
3. `clues` — each surviving player gives one short clue about their word
   without saying it. Optional timer, **off by default**.
4. `discussion` — open discussion. Optional timer, off by default.
5. `vote` — sequential private voting on the same phone (one voter at a time),
   then tally. Tie → re-vote restricted to the tied players (optionally after
   one extra clue each); if still tied, manual fallback: the host resolves
   (rock-paper-scissors) and enters the outcome.
6. `reveal` — show the eliminated player's role. If Mr. White is eliminated,
   he gets one guess at the civilians' word for an instant win.
7. `ended` — score screen. Points: Civil 2, Undercover 10, Mr. White 6.
   Score is per-game only — **no persistence**.

## Game rules (summary)

- Civilians (majority) all share one secret word. The Undercover gets a
  slightly different word. Mr. White gets no word.
- Civilians win when all Undercovers and Mr. White are eliminated.
- Infiltrators win when only 1 civilian remains (custom variants: infiltrators
  match civilian numbers).
- Elimination happens by vote each round; the eliminated player's role is
  revealed.

## Conventions

- **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `test:`,
  `refactor:`, …
- TypeScript strict; avoid `any` — if unavoidable, justify it in a comment.
- Prefer pure functions in `src/lib/game`; components stay thin and delegate.
- All user-facing strings in French.
- Tests live next to the code they test (`foo.ts` → `foo.test.ts`).

## Deployment

- GitHub Actions deploys `dist/` to Cloudflare Pages on push to `main` via
  `cloudflare/wrangler-action` (`pages deploy`, production branch `main`).
- Required repository secrets: `CLOUDFLARE_API_TOKEN` (token with
  *Account → Cloudflare Pages → Edit*) and `CLOUDFLARE_ACCOUNT_ID`.
- Workflow token permissions stay minimal: `contents: read`.
- The Pages project `undercover` must exist before the first deploy:
  `npx wrangler pages project create undercover --production-branch main`.
- Custom domain: attach it in the Cloudflare dashboard (Workers & Pages →
  `undercover` → Custom domains) once the domain is decided.

## Project management

- Labels: `bug`, `enhancement`, `game-logic`, `ui`, `words`, `docs`.
- Project board columns: **Backlog / In progress / Done**.
- Work is tracked as issues: pick one from Backlog, move it to In progress,
  close it when Done.

## Out of scope (for now)

- App icons / logo (manifest stays minimal until branding is decided).
- Score persistence between games.
- Branch protection / PR workflow.
- Anything requiring a backend or online word lists.

## Agent skills

### Issue tracker

Issues live in GitHub Issues on `LeszczyTom/undercover`, managed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical triage roles map 1:1 to GitHub labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.