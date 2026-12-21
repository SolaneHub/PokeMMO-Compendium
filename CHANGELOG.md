# Changelog

All notable changes to **PokéMMO Compendium** are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.4.3] - 2026-12-21

### Changed

- Replaced `reckless` and `wild-taste` Elite Four team presets with `ghost-dance`, `ghost-wing`, and `reversed-fate`, expanded `balanced-nightmare`, and updated `public/data/teams/index.json`.
- Updated Elite Four E2E assertions in `tests/e2e/flows.spec.ts` (`Burning Fist`, `Stealth Rock`) and home hero heading assertion in `tests/integration/appShellFlow.test.tsx` (`Welcome, Trainer.`).

## [0.4.2] - 2026-12-20

### Added

- Shared test glob and regex constants in `tests/harness/testPatterns.ts`, reused by `vite.config.ts`, `vitest.config.domain.ts`, and `architectureInvariants.test.ts`.
- New fuzz test suites: `tests/fuzz/importPokekingTeamFuzzer.test.ts` and `tests/fuzz/localTeamsMiddlewareFuzzer.test.ts`.
- Fresh `dist/` build guard in `playwright.config.ts` (skipped when `CI=true`) and `test:e2e:local` script in `package.json`.
- E2E test covering HTTP 500 retry recovery on `/elite-four` teams index and member strategy fetches, plus expanded PBT and integration coverage across `catchRateCalculation`, `calculatorsFlow`, `eliteFourFlow`, `pokedexFlow`, and `teamEditorFlow`.
- Architecture invariant forbidding obsolete `eliteFourTeams.json` references in documentation and `scripts/`.

### Changed

- Migrated standalone unit tests out of `src/` into PBT, integration, and fuzz suites; restricted `src/` unit tests to `*.pbt.test.ts` under `breeding/utils` and `catch-calculator/utils`.
- Updated `test:run` in `package.json` to run `pnpm run test:fast && pnpm run test:integration`.
- Stabilized `scripts/benchHotPaths.ts` with controlled warmup, multi-run cold/warm passes, and median reporting.
- Replaced obsolete `eliteFourTeams.json` documentation references in `AGENTS.md` and `ARCHITECTURE.md` with `public/data/teams/` sharded storage paths.

## [0.4.1] - 2026-12-20

### Added

- Accessible `aria-label` and `aria-pressed` attributes on `StatCircle`, `TreeScheme` zoom/reset controls and breeding tree nodes.
- Retryable `role="alert"` error banners with `Retry` buttons in `EliteFourPage` for teams index and member strategy loading failures, covered by integration tests.
- Accessible `aria-label` delete button in `TeamCard` and integration test covering save failure and retry recovery in `UserTeamEditorPage`.

### Changed

- Replaced array `.find()` scans with `Map` lookups in `catchRateCalculation.ts` and internalized helper functions (`getNestBallMultiplier`, `getDreamBallMultiplier`, `calculateBallMultiplier`).
- Removed unused empty slot placeholder elements from `TeamCard`.
- Streamlined utility unit tests (`pokedexDataExtraction`, `pokemonFormatters`, `pokemonHelpers`, `typeUtils`) and updated `pokedexFlow` mock count comment.
- Reordered `Add SPA 404 fallback` before `Check Bundle Budget` in `.github/workflows/release.yml`.

### Fixed

- Matched the `Blissey` label in the structured strategy modal E2E assertion (`1a16f9c`).
- Updated `smoke.spec.ts` breeding tree locator to use accessible role/name and `aria-pressed="true"`.

## [0.4.0] - 2026-12-20

### Added

- Structured strategy model with atomic `actions[]`, `tip`/`warning` notes, and categorized variations (`ai`, `unexpected`, `option`) rendered via stepper and badge UI in `StrategyModal` and `MoveColoredText`.
- Pokeking team importer script (`scripts/importPokekingTeam.ts`) with unit test coverage.
- Modular team datasets under `public/data/teams/` (`burning-fist`, `dingxianyou`, `oni-swamp`, plus migrated `reckless`, `wild-taste`, `balanced-nightmare`) and 7 new item sprites (`Covert_Cloak`, `Damp_Rock`, `Flying_Gem`, `Focus_Sash`, `Punching_Glove`, `Salac_Berry`, `Spooky_Plate`).

### Changed

- Replaced monolithic `public/data/eliteFourTeams.json` with `public/data/teams/index.json` and per-member strategy files (`<teamId>/<region>/<member>.json`).
- Updated `teamsService`, `localTeamsMiddleware`, `vite.config.ts`, `validateGameData`, `syncItemSprites`, `benchHotPaths`, Elite Four pages, team editor, and test/fuzz harnesses for the modular team layout.

### Fixed

- Used accessible label locator for the catch calculator search input in E2E smoke tests (`7b2882a`).

## [0.3.8] - 2026-12-20

### Changed

- Enabled Biome `preset: "all"`, `project`/`types` domains, and source assist actions (`noDuplicateClasses`, `useSortedPackageJson`, `useSortedProperties`) in `biome.json` with targeted overrides for scripts, tests, `ErrorBoundary`, and contexts.
- Applied Biome lint and formatting fixes across `package.json`, `scripts/`, `src/`, and `tests/` (120 files).

## [0.3.7] - 2026-12-20

### Added

- Fuzz suite `tests/fuzz/teamEditorStateFuzzer.test.ts` covering team editor state mutations and region coverage.
- Shared `filterPokedexByQuery` helper in `src/utils/pokemonHelpers.ts` supporting case-insensitive name and `dexId`/`id` matching.

### Changed

- Reused `filterPokedexByQuery` in `PokedexPage` and `scripts/benchHotPaths.ts`.
- Relocated `tests/integration/services.test.ts` to `src/services/services.test.ts` and registered `src/services/**/*.test.ts` in `vite.config.ts`, `vitest.config.domain.ts`, and `tests/ci/architectureInvariants.test.ts`.
- Added `pnpm run bench:perf` step to `.github/workflows/ci.yml`.
- Split `.github/workflows/release.yml` into `verify-and-build`, parallel `e2e-matrix` (chromium, firefox, webkit) consuming the `dist-release` artifact, and `publish-release`.

### Removed

- Redundant `src/pages/breeding/utils/breedingTree.test.ts` (edge cases folded into `breedingTree.pbt.test.ts`) and `src/types/pokemon.test.ts`.

## [0.3.6] - 2026-12-20

### Added

- Performance benchmark script `scripts/benchHotPaths.ts` (`pnpm run bench:perf`), wired into `pre-release` and `.github/workflows/release.yml`.
- Extracted `tests/harness/localTeamsInvoker.ts` helper for invoking the DEV-only local teams middleware.

### Changed

- Moved `zod` from `dependencies` to `devDependencies` in `package.json` and updated `pnpm-lock.yaml`.
- Updated `.github/workflows/ci.yml` to build once with `VITE_BASE_PATH=/PokeMMO-Compendium/`, add `dist/404.html`, and share `dist-e2e` as a workflow artifact with the E2E job.
- Updated `pre-release` script to include `bench:perf`, `404.html` fallback, and `/PokeMMO-Compendium/` base path.
- Expanded `tests/e2e/flows.spec.ts` assertions for Pickup Guide, Trainer Rerun Guide, and Super Trainers modal interactions.
- Relocated `tests/integration/localTeamsApi.test.ts` to `scripts/localTeamsMiddleware.test.ts` and trimmed redundant assertions across unit and integration tests.

## [0.3.5] - 2026-12-19

### Added

- Fuzz suites `tests/fuzz/dataQueryCacheFuzzer.test.ts` and `tests/fuzz/pokemonMoveTokenizerFuzzer.test.ts` covering LRU cache eviction and move/Pokémon color tokenization.
- Consolidated `tests/integration/appShellFlow.test.tsx` and expanded `tests/harness/offlineMockHarness.ts`, `tests/harness/setup.ts`, `guidesFlow`, and `teamEditorFlow` integration coverage.
- Architectural invariant forbidding `*.test.tsx` in `src/`, tests in `src/{context,hooks,app,components}/`, and orphan test files outside `test:fast` / `test:integration`.

### Changed

- Extracted pure `src/utils/pokemonMoveTokenizer.ts` from `src/utils/pokemonMoveColors.tsx`.
- Tightened E2E `assertNoRuntimeErrors` to enforce unexpected console errors and expanded `/breeding` smoke coverage to 6 IV + Nature Breeding node selection.
- Scoped `.github/workflows/ci.yml` test job to `pnpm run test:integration`, aligned `vite.config.ts` test globs, and updated `AGENTS.md` and `ARCHITECTURE.md`.
- Sped up `teamEditorFlow` queries and configured JSDOM `testTimeout` in `vite.config.ts`.

### Fixed

- Used deterministic positional keys for rows and pairs in `src/pages/breeding/components/TreeScheme.tsx` to avoid duplicate React keys in 6 IV + Nature Breeding trees.

### Removed

- Redundant unit/component test files in `src/` replaced by fuzz and `tests/integration/` suites.

## [0.3.4] - 2026-12-12

### Added

- Self-hosted item PNG sprites under `public/sprites/items/` synced via `scripts/syncItemSprites.ts` (`pnpm sync:items`), with `getItemSpriteUrl` helper, local sprite existence checks in `scripts/validateGameData.ts`, and a CI invariant forbidding `archives.bulbagarden.net` references in `src/`.
- Explicit `error` state in `PokedexContext` and `MovesContext`, plus an accessible `role="alert"` error banner with `Retry` recovery in `PokedexPage` (verified in integration and E2E tests).
- Full round-trip persistence and `TeamSchema` validation tests in `tests/integration/localTeamsApi.test.ts` and `tests/integration/teamEditorFlow.test.tsx`.

### Changed

- Added bounded LRU eviction (`MAX_CACHE_ENTRIES = 150`) and expired-entry cleanup to `src/hooks/useDataQuery.ts`.
- Replaced `useCatchProbability` in `CatchCalculatorPage` with `useMemo` over `calculateCatchRate` and migrated its ball/edge-case tests to `catchRateCalculation.test.ts`.
- Scoped `.github/workflows/ci.yml` to pull requests, added the SPA `404.html` fallback and 3-engine Playwright E2E matrix (`test:e2e:matrix`) to `.github/workflows/release.yml`, and updated `ARCHITECTURE.md`, `docs/COMMANDS.md`, and `docs/WORKFLOW.md`.

### Removed

- Redundant `src/pages/catch-calculator/hooks/useCatchProbability.ts` (and its test file) and duplicate `tests/harness/testUtils.tsx` helper.

## [0.3.3] - 2026-12-12

### Added

- Self-hosted Pokémon SVG sprites under `public/sprites/pokemon/` synced via `scripts/syncPokemonSprites.ts` (`pnpm sync:sprites`), with sprite existence and positional parity checks in `scripts/validateGameData.ts` and a CI invariant forbidding `raw.githubusercontent.com/PokeAPI` URLs in `src/`.
- Full 3-engine Playwright E2E matrix (`pnpm test:e2e:matrix` with `E2E_FULL_MATRIX=true` for Chromium, Firefox, and WebKit) in `playwright.config.ts` and `pre-release`.

### Changed

- Removed runtime Zod parsing from `pokedexService`, `movesService`, and `teamsService` reads (retaining DEV-only dynamic `TeamSchema` validation on writes), tightened the JS bundle budget to 1100 KB, and blocked Zod runtime artifacts in `scripts/checkBundleBudget.ts`.
- Replaced the dynamic regex in `src/utils/pokemonMoveColors.tsx` with a case-insensitive Trie lookup and expanded unit test coverage.
- Simplified `useDataQuery` cache management, unified `SortableStepItem` with improved accessibility in `my-teams` editor components, reused the `dist-e2e` build artifact in `.github/workflows/deploy.yml`, enabled CI on doc changes, and updated project documentation (`AGENTS.md`, `ARCHITECTURE.md`, `README.md`, `docs/COMMANDS.md`, `docs/WORKFLOW.md`).

### Removed

- Unused `my-teams` editor components (`EnemyPool.tsx`, `MyRoster.tsx`, `SortableNestedStepItem.tsx`) and obsolete `src/hooks/usePokemonUI.test.ts`.

## [0.3.2] - 2026-12-12

### Added

- Extracted hardened local teams API middleware (`scripts/localTeamsMiddleware.ts`) with atomic JSON writes, 2 MB body size limit (`413`), and Node integration tests (`tests/integration/localTeamsApi.test.ts`).
- Cross-reference validation in `scripts/validateGameData.ts` (and `scripts/validateGameData.test.ts`) verifying Pokémon and move names in `eliteFourTeams.json` and `raids.json` against `pokedex-summary.json`, `pokemonImageHelper`, and `moves.json`.
- Configurable `E2E_BASE_PATH`/`VITE_BASE_PATH` support in `playwright.config.ts` and subpath asset + `404.html` fallback verification in `tests/e2e/flows.spec.ts`.

### Changed

- Replaced wrapper hooks (`useBossFightsData`, `usePickupData`, `useRaidsData`, `useSuperTrainersData`, `useTrainerRerunData`) with direct exports from `src/data/staticGuides.ts`.
- Unified `teamsService` reads under `getTeams` / `TEAMS_QUERY_KEY`, removed the redundant `fullList` alias from `PokedexContext`, and translated router `errorElement` copy to English.
- Updated `.github/workflows/ci.yml` and `.github/workflows/deploy.yml` to run E2E against `/PokeMMO-Compendium/` with `404.html`, added integration/build/bundle checks to `.github/workflows/release.yml`, and aligned `AGENTS.md` and `ARCHITECTURE.md`.

## [0.3.1] - 2026-12-12

### Added

- Zod schema validation for static JSON datasets and Pokédex detail file parity in `scripts/validateGameData.ts` (with unit tests in `scripts/validateGameData.test.ts`).
- Integration test suite for `pokedexService`, `movesService`, and `teamsService` in `tests/integration/services.test.ts`.
- Architecture invariant check forbidding obsolete Firebase/Firestore/Emulator references in documentation (`tests/ci/architectureInvariants.test.ts`).
- End-to-End test gate (`e2e` job) before GitHub Pages deployment in `.github/workflows/deploy.yml`.

### Changed

- Gated `/my-teams` routes, sidebar link, and feature card behind `import.meta.env.DEV`, and validated `/__local-api/teams` payloads with `TeamSchema` in `vite.config.ts`.
- Simplified static guide data hooks (`useBossFightsData`, `usePickupData`, `useRaidsData`, `useSuperTrainersData`, `useTrainerRerunData`) and `TeamSchema` by removing obsolete async/Firestore fields.
- Updated Playwright E2E suites (`smoke.spec.ts`, `flows.spec.ts`) to run against real static datasets instead of network stubs, and aligned `AGENTS.md`, `ARCHITECTURE.md`, `README.md`, `docs/COMMANDS.md`, and `docs/WORKFLOW.md`.

### Fixed

- Fixed router `errorElement` recovery button to navigate to `import.meta.env.BASE_URL` instead of hardcoded `/`.

### Removed

- Legacy `.env.example`, dead `src/types/auth.ts`, unused `clearQueryCacheByPrefix` in `useDataQuery`, and obsolete `dumpTransformer` utility and tests.

## [0.3.0] - 2026-12-12

### Added

- Static JSON game datasets under `public/data/` (`pokedex-summary.json`, `moves.json`, `eliteFourTeams.json`, `pokemon/*.json`) and `src/data/` (`bossFights.json`, `pickup.json`, `raids.json`, `superTrainers.json`, `trainerRerun.json`).
- Local static data services under `src/services/` (`pokedexService`, `movesService`, `teamsService`) and Vite dev middleware (`/__local-api/teams`) for local team persistence.
- GitHub Pages deployment pipeline in `.github/workflows/deploy.yml` with `VITE_BASE_PATH` support and SPA `404.html` fallback.

### Changed

- Migrated `PokedexContext`, `MovesContext`, guide data hooks, `EliteFourPage`, and `MyTeams` hooks from Firestore to static JSON and local services.
- Aligned unit, integration, Playwright E2E, and `tests/ci/architectureInvariants.test.ts` suites with the Firebase-free static architecture.

### Removed

- Firebase SDK, Firestore rules/indexes, Firebase Hosting config (`.firebaserc`, `firebase.json`, `firestore/`), Firebase Emulator suite (`tests/emulator/`, `vitest.config.emulator.ts`), and `validateFirestoreRules` scripts.
- Authentication (`AuthContext`, `ProtectedRoute`, `AuthPage`) and Admin dashboard/editor pages and routes.

## [0.2.8] - 2026-12-03

### Fixed

- Validated Firestore `_summary` byte budget before mutating individual documents in `pokedexService` and `movesService`, and removed redundant double-chunking in `replaceAllPokedex`.
- Eliminated dual state and duplicate delete toasts in `MyTeamsPage` by migrating user team loading from `myTeamsLoader` to `useDataQuery`.

### Changed

- Removed static `moveTypeMap` from `pokemonMoveColors.tsx` and wired `MoveColoredText` directly to `MovesContext`.
- Removed dead CLI script `scripts/migrations/importDump.ts` and obsolete migration UI reference in `AdminDashboardPage`.
- Pruned mock-coupled hook unit tests, migrated context tests to `offlineMockHarness`, enforced a CI invariant forbidding `vi.mock` on `@/firebase/services/`, and aligned `ARCHITECTURE.md` and `AGENTS.md`.

## [0.2.7] - 2026-12-03

### Fixed

- Simplified `useDataQuery` fetch lifecycle, eliminated `refetch` key-change race condition, and added `clearQueryCacheByPrefix` with explicit cache invalidation on Admin Pokédex, bulk import, and team status mutations.
- Hardened `firestore/firestore.rules` to enforce matching `userId`/`ownerId` and timestamp types on `elite_four_teams` writes.

### Changed

- Aligned `savePokedexEntry` and `deletePokedexEntry` with `movesService` to own `_summary` updates at the service boundary.
- Removed unused service/hook exports, dropped legacy `move1..move4` Zod fallback and `scripts/migrations/migrateLegacyMoves.ts`.
- Replaced mocked Firestore service unit tests with emulator coverage and enforced the invariant in `tests/ci/architectureInvariants.test.ts`.
- Added `pull_request` trigger to `.github/workflows/ci.yml` and aligned `ARCHITECTURE.md` and `AGENTS.md`.

## [0.2.6] - 2026-12-03

### Added

- Firestore `_summary` UTF-8 byte budget guard (`assertFirestoreDocSizeBudget`, 850 KB limit) and `scripts/checkBundleBudget.ts` gate in CI/deploy/pre-release.
- Idempotent `scripts/migrations/migrateLegacyMoves.ts` script (`--dry-run` / `--execute`) for legacy `move1..move4` cleanup.
- Playwright E2E coverage for Admin flows (`tests/e2e/admin.spec.ts`) on desktop and mobile Chromium.

### Changed

- Normalized legacy `move1..move4` at the `TeamMemberSchema` Zod boundary and removed UI-layer fallback logic.
- Pruned brittle presentational component unit tests and enforced `src/pages/*/components/*.test.tsx` and `_summary` budget invariants in `tests/ci/architectureInvariants.test.ts`.
- Decomposed monolithic editor components in `my-teams/` and `admin/` and aligned `ARCHITECTURE.md` and `docs/COMMANDS.md`.

### Fixed

- Memoized derived maps/lists in `useRaidsData` and fixed stale-fetch tab race condition in `AdminTeamList`.

## [0.2.5] - 2026-12-03

### Changed

- Reorganized system tests and harnesses under root `tests/` (`harness`, `integration`, `emulator`, `e2e`, `fuzz`, `ci`) with `@tests/*` alias.
- Added `tests/ci/architectureInvariants.test.ts` to enforce Firestore Lite usage, provider boundaries, and version/docs parity.
- Added `.gitattributes`, `CHANGELOG.md`, `docs/README.md`, and GitHub issue templates; removed Pull Request automation (PR template, labeler, release-drafter).

## [0.2.4] - 2026-12-03

### Fixed

- Preserved active query listeners on `clearQueryCache` and fixed Firestore `collectionGroup` pagination and `TeamSchema` alignment.

### Changed

- Removed duplicate `MovesLayout` provider nesting and made `Pokedex` / `Moves` loading on-demand.
- Pruned brittle presentational UI unit tests and removed global coverage thresholds in favor of behavioral suites.
- Simplified static Firestore rules validator and added `firestore.indexes.json` verification.

### Added

- Authenticated `My Teams` Playwright E2E flows with offline Auth/Firestore stubs.
- Architectural trade-offs section in `ARCHITECTURE.md` and cleaned up broken README links.

## [0.2.3] - 2026-12-03

- Modularized `PokedexEditorPage`, deduplicated `offlineMockHarness` fixtures, added `dumpTransformer` fuzzer and catalog emulator tests, and hardened Biome/CI gates.

## [0.2.2] - 2026-12-03

- Expanded offline integration harness, extracted Playwright Firestore REST stub, and aligned documentation with quality gates.

## [0.2.1] - 2026-12-02

- Maintenance fixes and stability improvements.

## [0.2.0] - 2026-12-01

- Introduced structured testing tiers, Firestore rules hardening, and tooling upgrades.

## [0.1.0] - 2026-11-01

- Initial public release of PokéMMO Compendium.
