# AGENTS.md - Project Context for AI Agents

## Project Overview

**Name:** PokéMMO Compendium
**Description:** A comprehensive, interactive guide and toolset for the game PokéMMO. It features battle strategies, calculators (breeding, catch rate), database viewers (Pokédex, drops), and a DEV-only team builder (`/my-teams`).
**Type:** Static Single Page Application (SPA) with zero backend dependencies.

## Technology Stack

- **Frontend Framework:** React 19
- **Build Tool:** Vite 7
- **Styling:** Tailwind CSS 4
- **Routing:** React Router 7
- **Data & Validation:** Static JSON (`public/data/`), self-hosted sprites (`public/sprites/pokemon/`), bundled TypeScript datasets (`src/data/`), and Zod 4 schemas (`src/types/`) used at build/CI (`validate:data`) and in DEV middleware (excluded from production client bundle).
- **Deployment:** GitHub Pages (`https://solanehub.github.io/PokeMMO-Compendium/`)

## Project Structure

- **`public/data/`**: Static JSON datasets fetched at runtime (`pokedex-summary.json`, `pokemon/*.json`, `moves.json`, `teams/index.json`, and sharded per-member strategy files under `teams/`).
- **`public/sprites/pokemon/`**: Self-hosted Pokémon sprites (synced via `pnpm sync:sprites`).
- **`src/app/`**: Application entry point, global styles, central routing and providers.
- **`src/pages/`**: Feature-specific page components (lazy-loaded). `/my-teams` is mounted only when `import.meta.env.DEV` is true.
- **`src/components/`**: Atomic components (atoms, molecules, organisms, templates).
- **`src/context/`**: React contexts and providers (`PokedexContext`, `MovesContext`, `ToastContext`, `ConfirmationContext`).
- **`src/data/`**: Bundled static datasets (`bossFights.json`, `pickup.json`, `raids.json`, `superTrainers.json`, `trainerRerun.json`, `staticGuides.ts`).
- **`src/hooks/`**: Custom hooks (`useDataQuery` with in-memory TTL cache and in-flight deduplication).
- **`src/services/`**: Client-side data access services (fetching `public/data/*.json`, plus DEV-only `/__local-api/teams` persistence).
- **`src/types/`**: Domain schemas (Zod) and TypeScript types.
- **`src/utils/`**: Helper functions and pure domain utilities.
- **`src/constants/`**: Application constants.
- **`tests/`**: System test suites and harnesses separated from `src/` (`tests/harness/`, `tests/integration/`, `tests/e2e/`, `tests/fuzz/`, `tests/ci/`).

## Key Files

- **`src/app/App.tsx`**: Root providers shell and Outlet container.
- **`src/app/router.tsx`**: Central router configuration, code-splitting (lazy loading), and DEV-only `/my-teams` routes.
- **`src/services/`**: Domain data services reading `public/data/*.json` and persisting teams in DEV via `/__local-api/teams`.
- **`package.json`**: Dependencies and scripts.
- **`vite.config.ts`**: Vite configuration (path aliases, `VITE_BASE_PATH` handling, and `localTeamsPersistencePlugin` for `/__local-api/teams`).

## Build and Run

- **Development:**

  ```bash
  pnpm dev
  ```

  - Starts the Vite frontend (`http://localhost:5173`) with DEV-only `/my-teams` and `/__local-api/teams` middleware.
- **Production Build:**

  ```bash
  pnpm build
  ```

  - Runs `pnpm run type-check` and builds the static app to `dist/`.
- **Quality & Validation:**

  ```bash
  pnpm check
  pnpm validate
  pnpm check:bundle
  ```

  - `pnpm check`: Runs Biome lint, format, and import-sorting checks (`--error-on-warnings`).
  - `pnpm validate`: Unified pre-commit/CI gate (`type-check`, `check`, `test:fast`, `validate:data`).
  - `pnpm check:bundle`: Verifies `dist/` JS chunks against the bundle budget and ensures no Zod runtime artifacts are bundled.
  - `pnpm sync:sprites`: Syncs self-hosted Pokémon sprites into `public/sprites/pokemon/`.
- **Testing & Pre-Release:**

  ```bash
  pnpm test:fast
  pnpm test:ci
  pnpm test:integration
  pnpm test:e2e
  pnpm test:e2e:matrix
  pnpm pre-release
  ```

  - `pnpm test:fast`: Fast algorithmic domain, fuzz & CI invariant tests on pure Node (`vitest.config.domain.ts`).
  - `pnpm test:ci`: Architectural invariant tests (`tests/ci`, including exact partition with zero orphan tests).
  - `pnpm test:integration`: JSDOM integration tests (`tests/integration`). No `*.test.tsx` in `src/` and no tests in `src/{context,hooks,app,components}/`.
  - `pnpm test:e2e`: End-to-end tests with Playwright (Chromium desktop + mobile).
  - `pnpm test:e2e:matrix`: Full 3-engine E2E matrix (`E2E_FULL_MATRIX=true` — Chromium, Firefox, WebKit).
  - `pnpm pre-release`: Full release pipeline (`validate`, `test:integration`, `build`, `check:bundle`, `test:e2e:matrix`).

## Development Conventions

- **Path Aliases:** Use `@/` for `src/` and `@tests/` for `tests/` (configured in `vite.config.ts` and `tsconfig.*.json`).
- **Styling:** Use Tailwind CSS utility classes.
- **Data Handling:**
  - **Static Game Data:** Served from `public/data/*.json` (fetched via `src/services/` and cached by `useDataQuery`) or bundled in `src/data/`. Schemas in `src/types/` are validated at build/CI (`pnpm validate:data`), not in the production client bundle.
  - **DEV-Only Team Editor:** `/my-teams` is available only in `import.meta.env.DEV` and writes to `public/data/teams/index.json` and sharded per-member files under `public/data/teams/` via Vite's `/__local-api/teams` middleware.
- **Routing:** All routes are defined in `src/app/router.tsx`.
- **Component Structure:** Feature-based folder structure is preferred (`src/pages/<feature>/components`).
