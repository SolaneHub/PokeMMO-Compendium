# 🏛️ Architecture & Technical Design - PokéMMO Compendium

Questo documento descrive il modello mentale, i flussi dati, i contratti e i compromessi architetturali di **PokéMMO Compendium** (`v0.3.x`), una **Single Page Application (SPA) statica** senza backend runtime, distribuita su **GitHub Pages**.

---

## 1. Modello Mentale & Layer

L'applicazione è organizzata in layer indipendenti, senza librerie terze di state management o query caching:

- **Presentation Layer (`src/pages/<feature>/`, `src/components/ui/`)**: Pagine feature-scoped caricate in modo asincrono (`lazy` in `src/app/router.tsx`) e primitivi UI atomici con fallback locali per asset/sprite mancanti.
- **Context Layer (`src/context/`, montato in `src/app/Providers.tsx`)**:
  - `PokedexContext` e `MovesContext`: cataloghi indicizzati caricati **on-demand** alla prima richiesta invece che al boot.
  - `ToastContext` e `ConfirmationContext`: notifiche e dialoghi di conferma.
- **Query & Caching Engine (`src/hooks/useDataQuery.ts`)**: Cache in-memory basata su `Map` (`MAX_CACHE_SIZE = 200`, eviction FIFO O(1), TTL default 5 minuti) con deduplicazione delle promise in-flight.
- **Data Access Layer (`src/services/`, `public/data/`, `src/data/`)**:
  - Fetch dei JSON statici in `public/data/` validati a runtime con **Zod** (`src/types/`).
  - Dataset statici bundlati in `src/data/` e costanti di calcolo in `src/constants/`.
  - **Editor `/my-teams` solo-DEV**: montato esclusivamente quando `import.meta.env.DEV` è attivo; salva le modifiche su `public/data/eliteFourTeams.json` tramite il middleware Vite `/__local-api/teams`.

---

## 2. Flussi Dati: Statico vs DEV-Only

```mermaid
flowchart LR
    UI["UI (Pages / Components)"] --> Context["Context / useDataQuery (TTL Cache + In-Flight Dedup)"]
    Context --> Service["src/services/ (Zod safeParse)"]
    Service --> StaticJSON["public/data/*.json (GitHub Pages / Vite)"]
    UI -. "DEV-only (/my-teams)" .-> LocalAPI["/__local-api/teams (Vite Middleware)"]
    LocalAPI -. "writeFileSync (Zod validated)" .-> TeamsJSON["public/data/eliteFourTeams.json"]
```

---

## 3. Matrice di Verifica e Test (3 Livelli)

| Livello              | Script                  | Runtime / Scope                       | Scopo                                                                        |
| :------------------- | :---------------------- | :------------------------------------ | :--------------------------------------------------------------------------- |
| **1. Fast / Domain** | `pnpm test:fast`        | Node puro (`vitest.config.domain.ts`) | Test algoritmici, property-based (`fast-check`) e invarianti CI (`tests/ci`) |
| **2. Integration**   | `pnpm test:integration` | Vitest + JSDOM (`tests/integration`)  | Flussi multi-componente, context e servizi con fixture locali                |
| **3. E2E**           | `pnpm test:e2e`         | Playwright su build `dist/`           | Verifica end-to-end su viewport desktop e mobile                             |

Gate aggiuntivi:

- `pnpm validate`: `type-check` + `check` (Biome) + `test:fast` + `validate:data` (integrità referenziale dei JSON in `public/data/`).
- `pnpm check:bundle`: verifica che i chunk JS in `dist/` rispettino il bundle budget.
- `pnpm pre-release`: `validate` + `test:integration` + `build` + `check:bundle` + `test:e2e`.

---

## 4. Contratti, Invarianti e Compromessi Attuali

- **Zero backend / zero dipendenze pesanti**: Nessun SDK cloud o framework di stato esterno (`redux`, `mobx`, `zustand`, `@tanstack/react-query` vietati da invariante CI).
- **Routing SPA su GitHub Pages**: `deploy.yml` compila con `VITE_BASE_PATH=/PokeMMO-Compendium/` e copia `dist/index.html` in `dist/404.html` per gestire il fallback client-side.
- **Compromesso dati statici (`public/data/` vs `src/data/`)**: I JSON in `public/data/` mantengono leggero il bundle iniziale ma richiedono fetch HTTP on-demand; i dataset in `src/data/` e `src/constants/` garantiscono calcoli istantanei (es. Breeding, Catch Calculator) al costo di dover mantenere coerenti le fonti (verificato da `pnpm validate:data`).
- **Editing locale senza auth**: `/my-teams` è escluso dal bundle di produzione (`import.meta.env.DEV`); l'aggiornamento dei dati pubblici avviene tramite commit su Git dopo editing locale.
- **Lista posizionale per sprite sincroni (`src/constants/standardPokemonList.ts`)**: Mantiene un indice posizionale statico per risolvere gli sprite in modo sincrono senza attendere il fetch di `pokedex-summary.json`, introducendo una duplicazione controllata di nomi e ID rispetto ai dati runtime.
- **Dipendenza esterna da PokeAPI (`master`)**: Gli URL degli sprite puntano al repository `PokeAPI/sprites` sul branch `master`; eventuali cambi di struttura o indisponibilità upstream sono mitigati solo dai fallback locali UI.
