# 🏆 PokéMMO Compendium

**Your Ultimate Interactive Guide to Mastering PokéMMO**

Welcome to the **PokéMMO Compendium** — your comprehensive, step-by-step companion for conquering the most challenging battles and mastering essential game mechanics. Whether you're facing the Elite Four, breeding perfect Pokémon, calculating catch rates, or optimizing your farming strategies, this guide provides detailed, battle-tested approaches used by top players.

## 🎯 What This Guide Offers

### ⚔️ Battle Strategies & Walkthroughs

- **🏆 Elite Four**: Complete walkthroughs for every region (Kanto, Johto, Hoenn, Sinnoh, Unova) with proven team compositions and turn-by-turn strategies.
- **💀 Boss Fights**: Detailed guides for major boss encounters (Red, Ho-Oh, etc.), including enemy team analysis and optimal counters.
- **⚔️ Super Trainers**: Strategies to defeat the toughest NPC trainers in the game.
- **🤝 Raids**: Comprehensive raid guides with star-level filtering, role-based turn strategies, recommended builds, and mechanic breakdowns (HP thresholds, abilities).

### 🧰 Tools & Calculators

- **🧬 Breeding Planner**: Advanced calculator to determine the most efficient path for breeding 2x31, 3x31, or 5x31 competitive Pokémon, complete with cost visualization.
- **🧮 Catch Calculator**: Real-time probability calculator supporting all ball types, status conditions, HP percentages, and special ball mechanics (Dream, Nest, Timer Ball).
- **🔄 Trainer Reruns**: Optimized routes for Gym Runs and Trainer Reruns to maximize money making, including requirements and tips.
- **📦 Pickup Guide**: Searchable data on pickup items by region and location.
- **📚 Pokédex**: Fast, filterable database of Pokémon with sprites and basic info.

### ⚡ Technical Features

- **📱 Mobile-First Design**: Clean, responsive interface that works perfectly on any device.
- **📦 Static Data & DEV-Only Team Editor**: Game datasets are served as static JSON from `public/data/` (validated at build/CI with Zod via `pnpm validate:data`) or bundled in `src/data/`, with self-hosted Pokémon sprites in `public/sprites/pokemon/`. In development (`pnpm dev`), `/my-teams` provides a local team editor backed by Vite's `/__local-api/teams` middleware.
- **🌐 GitHub Pages Deployment**: Built with `VITE_BASE_PATH=/PokeMMO-Compendium/` and `dist/404.html` SPA fallback via GitHub Actions.
- **🔄 Workflow & Versioning**: Structured use of GitHub Labels and Semantic Versioning (see [WORKFLOW.md](./docs/WORKFLOW.md)).
- **🏛️ Architecture**: System layers, caching, security model, and architectural trade-offs (see [ARCHITECTURE.md](./ARCHITECTURE.md)).

---

## ⚡ Status

![React](https://img.shields.io/badge/React-19.2.4-00d8ff?logo=react&logoColor=white&style=flat)
![Vite](https://img.shields.io/badge/Vite-7.3.1-646CFF?logo=vite&logoColor=white&style=flat)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4.2.2-06B6D4?logo=tailwindcss&logoColor=white&style=flat)
![React Router](https://img.shields.io/badge/React_Router-7.14.0-CA4245?logo=react-router&logoColor=white&style=flat)
![GitHub Pages](https://img.shields.io/badge/GitHub_Pages-222222?logo=githubpages&logoColor=white&style=flat)
![License](https://img.shields.io/badge/License-Unlicense-blue)

---

## 📁 Project Structure

```bash
/
├── dist/               # Production build output
├── public/
│   ├── data/           # Static JSON game datasets (pokedex, moves, teams)
│   ├── sprites/        # Self-hosted Pokémon sprites (public/sprites/pokemon/)
│   └── ...             # Static assets (trainer portraits, icons)
├── src/
│   ├── app/            # Core app logic
│   │   ├── App.tsx     # Root provider shell & Outlet container
│   │   ├── Providers.tsx # Composition of app context providers
│   │   ├── router.tsx  # Central routing logic & lazy loading
│   │   ├── index.css   # Global styles & Tailwind directives
│   │   └── main.tsx    # Application DOM entry point
│   ├── data/           # Bundled static datasets
│   ├── services/       # Typed static JSON fetch services & DEV-only team API
│   ├── pages/          # Feature-specific pages
│   │   ├── boss-fights/      # Strategies for Bosses
│   │   ├── breeding/         # Breeding Calculator
│   │   ├── catch-calculator/ # Catch Rate Calculator
│   │   ├── elite-four/       # Elite Four Strategies
│   │   ├── my-teams/         # DEV-only Team Builder (/my-teams)
│   │   ├── pickup/           # Pickup Item Guide
│   │   ├── pokedex/          # Pokémon Database Viewer
│   │   ├── raids/            # Raid Battle Strategies
│   │   ├── super-trainers/   # Super Trainer Strategies
│   │   └── trainer-rerun/    # Gym Run / Money Making Routes
│   ├── components/     # UI components (Atomic Design)
│   ├── context/        # Global state and providers
│   ├── hooks/          # Custom React hooks
│   ├── types/          # Domain models & Zod schemas
│   ├── constants/      # App constants
│   └── utils/          # Helper functions
├── biome.json          # Biome lint & format configuration
├── package.json        # Dependencies and scripts
└── vite.config.ts      # Vite configuration
```

---

## 🚀 Getting Started

### Prerequisites

- **Node.js** (>=24.12.0)
- **pnpm** (>=10.33.0)

### Installation

1.  **Clone the repository:**

    ```bash
    git clone https://github.com/SolaneHub/PokeMMO-Compendium.git
    cd PokeMMO-Compendium
    ```
2.  **Install dependencies:**

    ```bash
    pnpm install
    ```

### Running Development Environment

```bash
pnpm dev
```

- **Frontend**: `http://localhost:5173`

### Building for Production

```bash
pnpm build
```

This compiles the application into the `dist/` directory, ready for deployment.

### Linting & Formatting

```bash
pnpm check        # Run Biome lint, format, and import sorting
pnpm lint:fix     # Auto-fix lint issues
pnpm format       # Format code with Biome
pnpm validate     # Run full validation check
```

---

## 💡 Inspiration & Credits

This compendium is a community-driven effort to aggregate knowledge for **PokéMMO** players.

- **Breeding & Pokédex**: Inspired by concepts from [PokéMMO Hub](https://pokemmohub.com/).
- **Elite Four, Red & Ho-Oh**: Strategies adapted from [Team Porygon](https://team-porygon-pokemmo.pages.dev/guides/EliteFour) and [PokeKing](http://pokeking.icu/).
- **Raids**: Based on content from the [caav](https://www.youtube.com/@caav.pokemmo) YouTube Channel.
- **Pickup**: Data sourced from [PokéMMO ShoutWiki](https://pokemmo.shoutwiki.com/).

---

## ©️ License

This project is released under the **[Unlicense](http://unlicense.org/)**.
It is free and unencumbered software released into the public domain. You can copy, modify, publish, use, sell, or distribute this software for any purpose, commercial or non-commercial.
