# 🏛️ Architecture & Technical Design - PokéMMO Compendium

Questo documento descrive il modello mentale, i flussi dati, i contratti e i compromessi architetturali di **PokéMMO Compendium** (`v0.3.x`), una **Single Page Application (SPA) statica** senza backend runtime, distribuita su **GitHub Pages**.

---

## 1. Modello Mentale & Layer

L'applicazione è organizzata in layer indipendenti, senza librerie terze di state management o query caching:

- **Presentation Layer (`src/pages/<feature>/`, `src/components/ui/`)**: Pagine feature-scoped caricate in modo asincrono (`lazy` in `src/app/router.tsx`), primitivi UI atomici e scanner lineare per la colorazione di mosse e Pokémon nei testi.
- **Context Layer (`src/context/`, montato in `src/app/Providers.tsx`)**:
  - `PokedexContext` e `MovesContext`: cataloghi indicizzati caricati **on-demand** alla prima richiesta invece che al boot, con gestione esplicita di stato `error` e `retry`.
  - `ToastContext` e `ConfirmationContext`: notifiche e dialoghi di conferma.
- **Query & Caching Engine (`src/hooks/useDataQuery.ts`)**: Cache in-memory LRU bounded (basata su `Map` con TTL, limite massimo di entry e deduplicazione delle promise in-flight).
- **Data Access & Assets (`src/services/`, `public/data/`, `public/sprites/`, `src/data/`)**:
  - Fetch dei JSON statici in `public/data/` senza validazione Zod nel bundle client di produzione; la validazione degli schemi (`src/types/`) avviene a build/CI (`pnpm validate:data`).
  - Sprite self-hosted in `public/sprites/pokemon/` (`pnpm sync:sprites`) e `public/sprites/items/` (`pnpm sync:items`).
  - Dataset statici bundlati in `src/data/` e costanti di calcolo in `src/constants/`.
  - **Editor `/my-teams` solo-DEV**: montato esclusivamente quando `import.meta.env.DEV` è attivo; salva le modifiche su `public/data/teams/index.json` e sui file sharded per membro in `public/data/teams/` tramite il middleware Vite `/__local-api/teams` (validato con Zod).

---

## 2. Flussi Dati: Statico vs DEV-Only

```mermaid
flowchart LR
    UI["UI (Pages / Components)"] --> Context["Context / useDataQuery (Minimal Cache + In-Flight Dedup)"]
    Context --> Service["src/services/ (Typed Fetch)"]
    Service --> StaticJSON["public/data/*.json & public/sprites/pokemon/"]
    UI -. "DEV-only (/my-teams)" .-> LocalAPI["/__local-api/teams (Vite Middleware)"]
    LocalAPI -. "writeFileSync (Zod validated)" .-> TeamsJSON["public/data/teams/ (index.json + sharded)"]
```

---

## 3. Matrice di Verifica e Test (3 Livelli)

| Livello              | Script                  | Runtime / Scope                       | Scopo                                                                        |
| :------------------- | :---------------------- | :------------------------------------ | :--------------------------------------------------------------------------- |
| **1. Fast / Domain** | `pnpm test:fast`        | Node puro (`vitest.config.domain.ts`) | Test algoritmici, property-based (`fast-check`) e invarianti CI (`tests/ci`) |
| **2. Integration**   | `pnpm test:integration` | Vitest + JSDOM (`tests/integration`)  | Flussi multi-componente, context e servizi con fixture locali                |
| **3. E2E**           | `pnpm test:e2e`         | Playwright su build `dist/`           | Verifica end-to-end (matrice completa a 3 engine con `pnpm test:e2e:matrix`) |

Gate aggiuntivi:

- `pnpm validate`: `type-check` + `check` (Biome) + `test:fast` + `validate:data` (schemi Zod, integrità referenziale in `public/data/` ed esistenza sprite in `public/sprites/pokemon/`).
- `pnpm check:bundle`: verifica che i chunk JS in `dist/` rispettino il bundle budget e non contengano artefatti runtime di Zod.
- `pnpm pre-release`: `validate` + `test:integration` + `build` + `check:bundle` + `test:e2e:matrix`.

---

## 4. Contratti, Invarianti e Compromessi Attuali

- **Zero backend / zero dipendenze pesanti**: Nessun SDK cloud o framework di stato esterno (`redux`, `mobx`, `zustand`, `@tanstack/react-query` vietati da invariante CI); `zod` è escluso dal bundle client di produzione.
- **Partizione test esatta e senza orfani**: Ogni `*.test.{ts,tsx}` fuori da `tests/e2e/` appartiene esclusivamente a `pnpm test:fast` (Node puro: `vitest.config.domain.ts`) oppure a `pnpm test:integration` (JSDOM: `tests/integration/`). Nessun `*.test.tsx` in `src/` e nessun test in `src/{context,hooks,app,components}/` (garantito da `tests/ci/architectureInvariants.test.ts`).
- **Routing SPA e Pipeline CI/CD**: `ci.yml` verifica le PR verso `main` (`fast-gate`, `test` con `test:integration`, `e2e`); `deploy.yml` funge da gate unico su `push` a `main` (`validate`, `test:integration`, `build` con `VITE_BASE_PATH=/PokeMMO-Compendium/`, copia `dist/index.html` in `dist/404.html`, `check:bundle`, `e2e`, `deploy`); `release.yml` esegue il gate completo con matrice E2E a 3 engine (`test:e2e:matrix`) sui tag `v*` prima di pubblicare la GitHub Release.
- **Compromesso dati statici (`public/data/` vs `src/data/`)**: I JSON in `public/data/` mantengono leggero il bundle iniziale ma richiedono fetch HTTP on-demand; i dataset in `src/data/` e `src/constants/` garantiscono calcoli istantanei al costo di dover mantenere coerenti le fonti (verificato da `pnpm validate:data`).
- **Editing locale senza auth**: `/my-teams` è escluso dal bundle di produzione (`import.meta.env.DEV`); l'aggiornamento dei dati pubblici avviene tramite commit su Git dopo editing locale.
- **Sprite self-hosted e indice posizionale (`src/constants/standardPokemonList.ts`)**: Gli sprite sono serviti localmente da `public/sprites/pokemon/` (nessuna dipendenza runtime esterna); l'indice posizionale statico consente la risoluzione sincrona senza attendere `pokedex-summary.json`, introducendo una duplicazione controllata di nomi e ID verificata in CI.
