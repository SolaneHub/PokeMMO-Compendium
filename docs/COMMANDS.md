# 🛠️ Useful Commands for PokeMMO Compendium

This file summarizes the main commands for development, testing, and deployment of the project.

## 🚀 Local Development

These commands are used to work on the project on your computer.

| Command        | Description                                                                                                  |
| :------------- | :----------------------------------------------------------------------------------------------------------- |
| **`pnpm dev`** | **Start the application.** Launches the frontend (Vite) in development mode.                                 |
| `pnpm preview` | Simulates the production build locally. Useful for checking that the site works correctly before deployment. |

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

Commands for unit, integration, emulator, E2E, and security/data verification.

| Command                 | Description                                                                                                       |
| :---------------------- | :---------------------------------------------------------------------------------------------------------------- |
| **`pnpm validate`**     | Pipeline unificata pre-commit e CI (`type-check`, `check` Biome, `test:fast`, `validate:data`, `validate:rules`). |
| `pnpm type-check`       | Verifica statica del type-checker TypeScript senza emissione (`tsc -b --noEmit`).                                 |
| `pnpm type-check:watch` | Verifica statica TypeScript in modalità watch (`tsc --noEmit --watch`).                                           |
| `pnpm test`             | Avvia Vitest in modalità watch interattiva.                                                                       |
| `pnpm test:fast`        | Esecuzione ultra-rapida dei test algoritmici di dominio su runtime Node puro (`vitest.config.domain.ts`).         |
| `pnpm test:ci`          | Esecuzione dei test sulle invarianti architetturali (`tests/ci`).                                                 |
| `pnpm test:integration` | Esecuzione dei test di integrazione (`tests/integration`).                                                        |
| `pnpm test:emulator`    | Esecuzione dei test contro Firebase Emulator (`firestore`, `auth`) con `vitest.config.emulator.ts`.               |
| `pnpm test:e2e`         | Esecuzione dei test end-to-end con Playwright.                                                                    |
| `pnpm pre-release`      | Pipeline completa pre-rilascio: `validate`, `test:integration`, `test:emulator`, `build` e `test:e2e`.            |
| `pnpm test:run`         | Esecuzione headless dell'intera suite di test con Vitest.                                                         |
| `pnpm test:all`         | Alias di `test:run` (`vitest run`).                                                                               |
| `pnpm test:domain`      | Alias di `test:fast` per i test algoritmici di dominio.                                                           |
| `pnpm test:coverage`    | Generazione report di copertura del codice.                                                                       |
| `pnpm test:ui`          | Interfaccia grafica interattiva di Vitest.                                                                        |
| `pnpm validate:data`    | Verifica dell'integrità referenziale dei dati statici di gioco.                                                   |
| `pnpm validate:rules`   | Valida sintassi, collezioni e sicurezza delle regole Firestore.                                                   |

## 🌐 Site Deployment (Firebase Hosting)

Deployment is automated via GitHub Actions on the `production` branch.

| Command      | Description                                                                          |
| :----------- | :----------------------------------------------------------------------------------- |
| `pnpm build` | Compila il progetto nella cartella `dist/` per la distribuzione su Firebase Hosting. |

## 🔥 Database (Firebase)

Commands to manage the database and security rules.

| Command                                | Description                                                                                          |
| :------------------------------------- | :--------------------------------------------------------------------------------------------------- |
| **`firebase deploy --only firestore`** | Publishes **security rules** (`firestore.rules`) and indexes (`firestore.indexes.json`) to Firebase. |

---

### 📝 Important Notes

- **Routing SPA su Firebase Hosting:** Il routing delle Single Page Application viene gestito nativamente tramite Firebase Hosting attraverso le regole di riscrittura in `firebase.json` (`rewrites` verso `/index.html`).
