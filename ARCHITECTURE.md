# 🏛️ Architecture & Technical Design - PokéMMO Compendium

Questo documento delinea l'architettura, le convenzioni progettuali e le garanzie qualitative alla base della **PokéMMO Compendium Single Page Application (SPA)**.

---

## 1. Visione Architetturale e Filosofia

PokéMMO Compendium è concepita come una **Single Page Application ad alte prestazioni, deterministica e a basso consumo di risorse**:

- **Modern Web Stack**: Costruita su **React 19**, **Vite 7** e **Tailwind CSS 4**.
- **Zero Framework di Stato Esterni**: Nessuna dipendenza ingombrante di terze parti per lo stato (no Redux, no MobX, no TanStack Query / React Query). Lo stato globale è distribuito su React Context mirati e un custom caching engine reattivo.
- **Bundle Parsimonioso e Build Ultra-Rapida**: Code splitting selettivo (`manualChunks` in Rollup per isolare il vendor React e il vendor Firebase), overhead di compilazione azzerato e tempi di build di produzione nell'ordine di ~2 secondi.

---

## 2. Stratificazione dell'Applicazione

L'architettura del codice è rigorosamente suddivisa in layer indipendenti a responsabilità singola:

### 🎨 Presentation Layer

- **Pagine Feature-Scoped (`src/pages/<feature>/`)**: Componenti pagina caricati in modo asincrono (`lazy` / code-split) orchestrati dal router centrale (`src/app/router.tsx`).
- **Atomic UI Components (`src/components/ui/`)**: Primitivi atomici riutilizzabili (`PokemonSpriteCircle`, `PokemonCard`, `ItemImage`, modali e dropdown) dotati di fallback difensivi locali per gestire gracefully errori di rete o asset grafici mancanti senza crash visivi.

### 🔄 State & Context Layer (`src/context/`)

- Contesti React dedicati alla gestione delle macro-aree dell'applicazione (composti in `src/app/Providers.tsx`):
  - `AuthContext`: Stato di sessione utente Firebase e privilegi amministrativi.
  - `PokedexContext`: Database indicizzato Pokémon con lookup maps (`pokemonMap`, `pokemonColorMap`), caricato **on-demand** alla prima richiesta invece che al boot dell'app.
  - `MovesContext`: Catalogo e type-mapping delle mosse Pokémon, anch'esso caricato **on-demand** per evitare fetch inutili sulle rotte che non lo usano.
  - `ToastContext` & `ConfirmationContext`: Interfaccia reattiva per notifiche e dialoghi di conferma.

### ⚡ Caching & In-Flight Query Engine (`src/hooks/useDataQuery.ts`)

- Motore di interrogazione e caching in-memory progettato per sostituire librerie terze:
  - **Cache in-memory con TTL**: Time-to-live configurabile (default 5 minuti) per prevenire roundtrip ridondanti.
  - **Deduplicazione Promises in-flight**: Se una query verso una chiave è già in esecuzione, le richieste concorrenti condividono la medesima promise.
  - **Diagnostica DEV**: Accesso agli internals in ambiente di sviluppo tramite `window.__POKEMMO_CACHE__` (`getCache`, `getInflight`, `clear`, `getStats`).

### 💾 Data Access & Persistence Layer (`src/firebase/services/`)

- Utilizzo esclusivo di **Firebase Firestore Lite REST SDK** (`firebase/firestore/lite`): nessun canale WebSocket persistente o background polling non necessario, riducendo drasticamente il consumo di batteria e traffico dati.
- **Zod Schema Safe-Parsing a Runtime**: Ogni payload ricevuto da Firestore viene validato programmaticamente contro gli schemi Zod corrispondenti prima di propagarsi nell'applicazione. Questo garantisce l'isolamento totale da discrepanze o corruzioni del database.

### 📐 Domain Models & Schemas (`src/types/`)

- Schemi Zod e tipi TypeScript inferiti (`z.infer<typeof ...>`) rappresentano l'**unica fonte di verità (Single Source of Truth)** per tutti i modelli di dominio (Pokemon, BossFight, SuperTrainer, Raid, Pickup, TrainerRerun, Team).

### 🏷️ Static Domain Constants (`src/constants/`)

- Dati immutabili e costanti di calcolo di gioco (`standardPokemonList.ts`, `breedingConstants.ts`, ecc.) versionati con il codice per calcoli istantanei client-side.

---

## 3. Modello di Sicurezza e Autorizzazione

Il modello di sicurezza implementa il principio del **Defense-in-Depth** su due livelli complementari:

### 🛡️ Client Gating

- `ProtectedRoute.tsx`: Incapsula le rotte riservate agli utenti autenticati o dotati di privilegi speciali (es. creazione/modifica team e pannelli amministrativi), reindirizzando accessi non autorizzati.

### 🔒 Server Gating (`firestore/firestore.rules`)

- Regole Firestore dichiarative validate staticamente prima di ogni deploy:
  - **`isAdmin()`**: Verifica sicura che controlla i custom claims crittografati nel token JWT (`request.auth.token.admin == true`), impedendo escalation basate su campi modificabili nel documento.
  - **`isOwner(userId)`**: Controlla l'ownership puntuale dei documenti (`request.auth.uid == userId`).
  - **`notUpdating(protectedFields)`**: Blocca tassativamente la modifica di attributi sensibili (`['admin', 'role', 'permissions', 'createdAt', 'banned']`) durante gli update utente.
  - **Isolamento in Lettura e Scrittura**: Protezione stringente delle collezioni private e scrittura ristretta a `isAdmin()` per tutte le collezioni statiche di gioco (`pokedex`, `raids`, `super_trainers`, `pickup`, `boss_fights`, `trainer_rerun`, `moves`).

---

## 4. Testing Matrix e Verification Gates

La strategia di testing garantisce affidabilità, assenza di regressioni e confidenza prima del rilascio:

- **Algorithmic Domain Tests (`pnpm test:fast`)**:
  - Test unitari algoritmici ultra-veloci (<400ms) eseguiti direttamente su **Node runtime puro** (`vitest.config.domain.ts`) senza l'overhead di JSDOM.
- **Integration Tests (`pnpm test:integration`)**:
  - Suite basata su **Vitest**, **JSDOM** e **React Testing Library** focalizzata su flussi multi-componente, context e servizi con mock (i micro-unit test UI presentazionali in `src/pages/*/components/` sono stati potati e vietati da invariante CI a favore di test di integrazione ed E2E ad alto segnale).
- **Property-Based Testing (PBT)**:
  - Utilizzo di `fast-check` per testare le formule matematiche critiche (calcolo probabilità catch rate e alberi genealogici di breeding) con centinaia di combinazioni generate casualmente.
- **Test Factories (`tests/harness/factories.ts`)**:
  - Funzioni generatrici di mock tipizzate al 100% per tutti i modelli di dominio, eliminando qualsiasi type assertion o cast non sicuro (`as unknown as ...`).
- **Quality Gates Pipeline (`pnpm validate`)**:
  - Pipeline unificata pre-commit e CI: `type-check` (TypeScript), `check` (Biome lint + format + import sorting), `test:fast`, `validate:data` (integrità referenziale dati statici) e `validate:rules` (sicurezza e sintassi regole Firestore).

---

## 5. Mappa Contratti Dati & Flussi

### 🔄 Flusso Dati End-to-End

```mermaid
flowchart LR
    UI["UI (Pages / Components)"] --> Context["Context / useDataQuery (TTL Cache + In-Flight Dedup)"]
    Context --> Service["Firebase Service (Zod safeParse)"]
    Service --> Firestore["Firestore Lite (REST SDK)"]
```

### 🗄️ Collezioni Firestore

| Collezione                     | Pattern di Accesso                                      | Indice Richiesto                                                          | Regola di Scrittura                             |
| :----------------------------- | :------------------------------------------------------ | :------------------------------------------------------------------------ | :---------------------------------------------- |
| `users`                        | Lettura/scrittura per `uid`                             | Nessuno (document lookup)                                                 | `isOwner(uid)` + `notUpdating(protectedFields)` |
| `users/{uid}/elite_four_teams` | `collectionGroup` (team pubblici) / subcollection `uid` | `COLLECTION_GROUP`: `(status, isPublic)` e `(status, isPublic, __name__)` | `isOwner(uid)` (o `isAdmin()`)                  |
| `pokedex` + `_summary`         | 1-read `_summary` (catalogo) / doc lookup               | Nessuno                                                                   | `isAdmin()`                                     |
| `moves` + `_summary`           | 1-read `_summary` (catalogo) / doc lookup               | Nessuno                                                                   | `isAdmin()`                                     |
| `raids`                        | Lettura collezione / doc lookup                         | Nessuno                                                                   | `isAdmin()`                                     |
| `super_trainers`               | Lettura collezione / doc lookup                         | Nessuno                                                                   | `isAdmin()`                                     |
| `pickup`                       | Lettura collezione / doc lookup                         | Nessuno                                                                   | `isAdmin()`                                     |
| `boss_fights`                  | Lettura collezione / doc lookup                         | Nessuno                                                                   | `isAdmin()`                                     |
| `trainer_rerun`                | Lettura collezione / doc lookup                         | Nessuno                                                                   | `isAdmin()`                                     |

### 🧪 Matrice dei 4 Livelli di Esecuzione Test e CI

| Livello                  | Script                               | Runtime / Scope                                                                                                                                                                                                      | Scopo                                                                                                                         |
| :----------------------- | :----------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------- |
| **1. Fast / Domain**     | `pnpm test:fast`                     | Node puro (`vitest.config.domain.ts`)                                                                                                                                                                                | Test unitari algoritmici e property-based (`fast-check`) senza JSDOM                                                          |
| **2. Integration**       | `pnpm test:integration`              | Vitest + JSDOM (`tests/integration`)                                                                                                                                                                                 | Flussi multi-componente, context e servizi con mock                                                                           |
| **3. Emulator**          | `pnpm test:emulator`                 | Firebase Emulator (`firestore, auth`) + Vitest (`ci.yml` & `pre-release`)                                                                                                                                            | Verifica regole `firestore.rules`, indici e query reali                                                                       |
| **4. E2E / Pre-Release** | `pnpm test:e2e` / `pnpm pre-release` | Playwright (smoke su push `main`, suite completa su `production` inclusi flussi autenticati e Admin) / Pipeline completa (`validate` + `test:integration` + `test:emulator` + `build` + `check:bundle` + `test:e2e`) | Verifica end-to-end su build di produzione (rotte pubbliche, autenticate e Admin) e gate sul bundle budget prima del rilascio |

- **Deploy Automatico (`deploy.yml`)**: Su push verso `production`, la pipeline esegue il deploy automatico su Firebase Hosting e pubblica `firestore.rules` e `firestore.indexes.json`.

### 🔑 Contratti e Invarianti Chiave

- **Cache O(1), TTL e Invalidazione (`src/hooks/useDataQuery.ts`)**: Cache in-memory basata su `Map` con limite `MAX_CACHE_SIZE = 200` (eviction O(1) della chiave più vecchia in ordine di inserimento) e `DEFAULT_QUERY_TTL` di 5 minuti, con deduplicazione delle promise in-flight. Le mutazioni Admin devono invalidare esplicitamente le chiavi coinvolte tramite `clearQueryCache` / `clearQueryCacheByPrefix` (es. `pokemon:*` e `teams:approved`).
- **Invariante Test Servizi Firestore (`tests/ci/architectureInvariants.test.ts`)**: È vietato mockare i servizi Firestore di `src/firebase/services/` nei test; la loro verifica avviene esclusivamente contro dati e regole reali in `tests/emulator/` (`pnpm test:emulator`).
- **Transizioni Pure (`src/utils/strategyStateMachine.ts`)**: State machine pura e immutabile per la navigazione delle strategie (`createInitialStrategyState`, `initializeStrategyState`, `navigateToVariationState`, `navigateBackState`, `resetStrategyState`).
- **Flusso Auth & Admin**: Gating client-side tramite `ProtectedRoute` accoppiato alla verifica server-side del custom claim JWT `admin` (`request.auth.token.admin == true` in `firestore.rules`).
- **Pipeline di Import (`dumpTransformer`)**: Trasformazione e normalizzazione deterministica dei dump di gioco prima della validazione Zod e persistenza su Firestore.

---

## 6. Compromessi Architetturali e Tensioni Attuali

- **Budget byte su `_summary` (`pokedex` e `moves`)**: Il pattern 1-read riduce costi e latenza aggregando i cataloghi in un singolo documento `_summary`. Un guard automatico (`assertFirestoreDocSizeBudget`, soglia 850 KB rispetto al limite rigido di 1 MiB Firestore) previene scritture oltre budget; una crescita ulteriore richiederebbe comunque sharding o paginazione.
- **Tensione `myTeamsLoader` vs `useDataQuery`**: `myTeamsLoader` carica i team utente tramite React Router loader anziché `useDataQuery`, bypassando la cache TTL e la deduplicazione in-flight condivisa dal resto dell'app.
- **Tensione `moveTypeMap` statico vs `MovesContext`**: `pokemonMoveColors.tsx` mantiene un `moveTypeMap` statico di 42 mosse per il rendering sincrono dei badge, introducendo una duplicazione parziale rispetto al catalogo dinamico di `MovesContext`.
- **Duplicazione intenzionale `standardPokemonList.ts` vs Firestore `pokedex`**: La lista statica client-side garantisce calcoli istantanei e zero dipendenze di rete per tool come Breeding/Catch Calculator, accettando il costo di dover mantenere allineate due fonti quando cambiano i dati di gioco.
- **Trade-off `offlineMockHarness` vs Firebase Emulator**: L'harness offline in-memory consente test di integrazione rapidi senza avviare Java/Firebase CLI, ma simula la semantica Firestore; la verifica reale di `firestore.rules`, indici e query rimane delegata a `pnpm test:emulator`.
