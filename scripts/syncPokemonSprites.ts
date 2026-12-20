import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { variantIds } from "../src/utils/pokemonImageHelper";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Immutable commit SHA of PokeAPI/sprites (never use floating master branch)
const POKEAPI_SPRITES_SHA = "d7b009d97244ac1454f6ef44ed808ad5b9f8edab";
const SPRITE_SOURCE_BASE = `https://raw.githubusercontent.com/PokeAPI/sprites/${POKEAPI_SPRITES_SHA}/sprites/pokemon/other/dream-world`;

const OUTPUT_DIR = path.join(rootDir, "public", "sprites", "pokemon");
const POKEDEX_SUMMARY_PATH = path.join(
  rootDir,
  "public",
  "data",
  "pokedex-summary.json"
);
const CONCURRENCY_LIMIT = 12;

interface PokedexSummaryEntry {
  id: number;
  dexId?: number;
}

function collectRequiredSpriteIds(): number[] {
  const raw = fs.readFileSync(POKEDEX_SUMMARY_PATH, "utf8");
  const summary = JSON.parse(raw) as PokedexSummaryEntry[];
  const ids = new Set<number>();

  for (const entry of summary) {
    const spriteId =
      typeof entry.dexId === "number" && entry.dexId > 0
        ? entry.dexId
        : entry.id;
    if (typeof spriteId === "number" && spriteId > 0) {
      ids.add(spriteId);
    }
  }

  for (const id of Object.values(variantIds)) {
    if (typeof id === "number" && id > 0) {
      ids.add(id);
    }
  }

  return Array.from(ids).sort((a, b) => a - b);
}

async function downloadSprite(id: number): Promise<"downloaded" | "skipped"> {
  const destPath = path.join(OUTPUT_DIR, `${id}.svg`);
  if (fs.existsSync(destPath)) {
    const stat = fs.statSync(destPath);
    if (stat.size > 0) {
      return "skipped";
    }
  }

  const url = `${SPRITE_SOURCE_BASE}/${id}.svg`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status} ${response.statusText} for ${url}`
    );
  }

  const svgContent = await response.text();
  if (!svgContent.includes("<svg")) {
    throw new Error(`Invalid SVG payload received for ID ${id} from ${url}`);
  }

  fs.writeFileSync(destPath, svgContent, "utf8");
  return "downloaded";
}

async function runWithConcurrency<T>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<void>
): Promise<void> {
  let index = 0;

  function next(): Promise<void> {
    const currentIndex = index;
    if (currentIndex >= items.length) {
      return Promise.resolve();
    }
    index += 1;
    const item = items[currentIndex];
    const work = item === undefined ? Promise.resolve() : worker(item);
    return work.then(next);
  }

  const workers = Array.from({ length: Math.min(limit, items.length) }, () =>
    next()
  );
  await Promise.all(workers);
}

async function main(): Promise<void> {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const ids = collectRequiredSpriteIds();

  let downloaded = 0;
  let skipped = 0;
  const failures: { id: number; error: string }[] = [];

  console.log(
    `🔄 Syncing ${ids.length} Pokémon SVG sprites from PokeAPI/sprites@${POKEAPI_SPRITES_SHA.slice(0, 7)}...`
  );

  await runWithConcurrency(ids, CONCURRENCY_LIMIT, async (id) => {
    try {
      const result = await downloadSprite(id);
      if (result === "downloaded") {
        downloaded += 1;
      } else {
        skipped += 1;
      }
    } catch (error) {
      failures.push({
        id,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  console.log(
    `✅ Sprite sync complete: ${downloaded} downloaded, ${skipped} skipped (already present), ${failures.length} failed.`
  );

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`❌ ID ${failure.id}: ${failure.error}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("❌ Fatal error during sprite sync:", error);
  process.exit(1);
});
