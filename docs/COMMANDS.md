# 🛠️ Useful Commands for PokeMMO Compendium

This file summarizes the main commands for development, testing, and deployment of the project.

## 🚀 Local Development

These commands are used to work on the project on your computer.

| Command        | Description                                                                                                                                    |
| :------------- | :--------------------------------------------------------------------------------------------------------------------------------------------- |
| **`pnpm dev`** | **Start the application.** Launches the Vite frontend (`http://localhost:5173`) with DEV-only `/my-teams` and `/__local-api/teams` middleware. |
| `pnpm preview` | Simulates the production build locally (`dist/`).                                                                                              |

## ✨ Code Quality

Use these commands to keep the code clean and organized.

| Command             | Description                                                                                                                      |
| :------------------ | :------------------------------------------------------------------------------------------------------------------------------- |
| **`pnpm check`**    | Runs Biome lint, format, and import-sorting checks in a single pass with `--error-on-warnings` (binding both locally and in CI). |
| `pnpm lint`         | Checks for code and CSS issues using Biome.                                                                                      |
| `pnpm lint:fix`     | Auto-fixes safe lint issues using Biome.                                                                                         |
| `pnpm format`       | Formats all code using Biome.                                                                                                    |
| `pnpm format:check` | Checks formatting without modifying files.                                                                                       |
| `pnpm fix:all`      | Runs `biome check --write .` (format + lint + organize imports).                                                                 |

## 🧪 Testing & Verification

Commands for unit, integration, E2E, and static data verification.

| Command                 | Description                                                                                                                                |
| :---------------------- | :----------------------------------------------------------------------------------------------------------------------------------------- |
| **`pnpm validate`**     | Pipeline unificata pre-commit e CI (`type-check`, `check` Biome, `test:fast`, `validate:data`).                                            |
| `pnpm type-check`       | Verifica statica del type-checker TypeScript senza emissione (`tsc -b --noEmit`).                                                          |
| `pnpm type-check:watch` | Verifica statica TypeScript in modalità watch (`tsc --noEmit --watch`).                                                                    |
| `pnpm test`             | Avvia Vitest in modalità watch interattiva.                                                                                                |
| `pnpm test:fast`        | Esecuzione ultra-rapida dei test algoritmici di dominio e invarianti CI su runtime Node puro (`vitest.config.domain.ts`).                  |
| `pnpm test:ci`          | Esecuzione dei test sulle invarianti architetturali (`tests/ci`).                                                                          |
| `pnpm test:integration` | Esecuzione dei test di integrazione (`tests/integration`).                                                                                 |
| `pnpm test:e2e`         | Esecuzione dei test end-to-end con Playwright (Chromium desktop e mobile).                                                                 |
| `pnpm test:e2e:matrix`  | Matrice E2E completa a 3 engine (`E2E_FULL_MATRIX=true` — Chromium, Firefox, WebKit).                                                      |
| `pnpm pre-release`      | Pipeline completa pre-rilascio: `validate`, `test:integration`, `build`, `check:bundle` e `test:e2e:matrix`.                               |
| `pnpm test:run`         | Esecuzione headless dell'intera suite di test con Vitest.                                                                                  |
| `pnpm test:coverage`    | Generazione report di copertura del codice.                                                                                                |
| `pnpm test:ui`          | Interfaccia grafica interattiva di Vitest.                                                                                                 |
| `pnpm check:bundle`     | Verifica che i chunk JS di `dist/` rispettino il bundle budget e non contengano artefatti runtime di Zod (`scripts/checkBundleBudget.ts`). |
| `pnpm sync:items`       | Sincronizza gli sprite degli oggetti self-hosted in `public/sprites/items/` (`scripts/syncItemSprites.ts`).                                |
| `pnpm sync:sprites`     | Sincronizza gli sprite Pokémon self-hosted in `public/sprites/pokemon/` (`scripts/syncPokemonSprites.ts`).                                 |
| `pnpm validate:data`    | Verifica schemi Zod, integrità referenziale in `public/data/` ed esistenza degli sprite in `public/sprites/`.                              |

## 🌐 Site Deployment (GitHub Pages)

Deployment is automated via GitHub Actions on the `main` branch (`.github/workflows/deploy.yml`).

| Command      | Description                                                                                   |
| :----------- | :-------------------------------------------------------------------------------------------- |
| `pnpm build` | Compila il progetto nella cartella `dist/` (`VITE_BASE_PATH=/PokeMMO-Compendium/` in deploy). |

---

### 📝 Important Notes

- **Routing SPA su GitHub Pages:** Il workflow di deploy copia `dist/index.html` in `dist/404.html` per gestire il fallback client-side delle rotte SPA.
- **Pipeline GitHub Actions:** `ci.yml` verifica le `pull_request` verso `main`; `deploy.yml` è il gate unico su `push` a `main` (`validate`, `test:integration`, `build`, `check:bundle`, `e2e`, `deploy`); `release.yml` esegue il gate a 3 engine (`test:e2e:matrix`) sui tag `v*` prima di pubblicare la GitHub Release.
