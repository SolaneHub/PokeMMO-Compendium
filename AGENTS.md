# AGENTS.md - Project Context for AI Agents

## Project Overview

**Name:** PokéMMO Compendium
**Description:** A comprehensive, interactive guide and toolset for the game PokéMMO. It features battle strategies, calculators (breeding, catch rate), database viewers (Pokédex, drops), and user-specific features like team building.
**Type:** Single Page Application (SPA) with Firebase integration.

## Technology Stack

- **Frontend Framework:** React 19
- **Build Tool:** Vite 7
- **Styling:** Tailwind CSS 4
- **Routing:** React Router 7
- **Backend (Cloud):** Firebase (Firestore, Authentication) for user and public game data.
- **Deployment:** Firebase Hosting (https://pokemmo-compendium.web.app/)

## Project Structure

- **`src/app/`**: Application entry point, global styles, central routing and providers.
- **`src/pages/`**: Feature-specific page components.
- **`src/components/`**: Atomic components (atoms, molecules, organisms, templates).
- **`src/context/`**: React contexts and providers (Auth, Pokedex, Moves, Toast, Confirmation).
- **`src/hooks/`**: Custom hooks.
- **`src/types/`**: Domain schemas and TypeScript types (Pokemon, Strategy, TrainerRerun, BossFights, etc.).
- **`src/utils/`**: Helper functions and utilities.
- **`src/constants/`**: Application constants.
- **`src/firebase/`**: Firebase configuration and domain-specific services.
- **`src/firebase/services/`**: Split services for Firestore operations (Teams, Pokedex, Moves, etc.).
- **`tests/`**: System test suites and harnesses separated from `src/` (`tests/harness/`, `tests/integration/`, `tests/emulator/`, `tests/e2e/`, `tests/fuzz/`, `tests/ci/`).

## Key Files

- **`src/app/App.tsx`**: Root providers shell and Outlet container.
- **`src/app/router.tsx`**: Central router configuration, code-splitting (lazy loading) and route tree.
- **`src/firebase/services/`**: Collection of domain-specific Firestore services.
- **`package.json`**: Dependencies and scripts.
- **`vite.config.ts`**: Vite configuration (includes path aliases and base URL handling).

## Build and Run

- **Development:**

  ```bash
  pnpm dev
  ```

  - Starts the Vite frontend (localhost:5173).
- **Production Build:**

  ```bash
  pnpm build
  ```

  - Runs `pnpm run type-check` and builds the app to the `dist/` folder.
- **Quality & Validation:**

  ```bash
  pnpm check
  pnpm validate
  ```

  - `pnpm check`: Runs Biome lint, format, and import-sorting checks.
  - `pnpm validate`: Unified pre-commit/CI gate (`type-check`, `check`, `test:fast`, `validate:data`, `validate:rules`).
- **Testing & Pre-Release:**

  ```bash
  pnpm test:fast
  pnpm test:integration
  pnpm test:emulator
  pnpm test:e2e
  pnpm pre-release
  ```

  - `pnpm test:fast`: Fast algorithmic domain & CI invariant tests on pure Node (`vitest.config.domain.ts`).
  - `pnpm test:ci`: Architectural invariant tests (`tests/ci`).
  - `pnpm test:integration`: Integration tests (`tests/integration`).
  - `pnpm test:emulator`: Firestore & Auth rules/queries tests against Firebase Emulator.
  - `pnpm test:e2e`: End-to-end tests with Playwright.
  - `pnpm pre-release`: Full release pipeline (`validate`, `test:integration`, `test:emulator`, `build`, `test:e2e`).

## Development Conventions

- **Path Aliases:** Use `@/` for `src/` and `@tests/` for `tests/` (configured in `vite.config.ts` and `tsconfig.*.json`).
- **Styling:** Use Tailwind CSS utility classes.
- **Data Handling:**
  - **Game & User Data:** Stored in Firebase Firestore. Accessed via domain-specific services in `src/firebase/services/`.
  - **Cache Invalidation & Testing:** Admin mutations must invalidate affected `useDataQuery` keys via `clearQueryCache` / `clearQueryCacheByPrefix` (e.g., `pokemon:*`, `teams:approved`).
  - **Firestore Service Tests:** Mocking `src/firebase/services/` is forbidden; test Firestore services exclusively against real rules and queries in `tests/emulator/`.
- **Routing:** All routes are defined in `src/app/router.tsx`. Protected routes are wrapped in `<ProtectedRoute>`.
- **Component Structure:** Feature-based folder structure is preferred (`src/pages/<feature>/components`).
