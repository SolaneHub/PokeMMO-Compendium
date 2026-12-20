import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { BALL_TYPES } from "../src/constants/calculatorConstants";
import { pickupPokemonBuilds } from "../src/constants/pickupBuilds";
import { formatItemNameForUrl } from "../src/utils/pokemonImageHelper";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

// Immutable commit SHA of PokeAPI/sprites (never use floating master branch)
const POKEAPI_SPRITES_SHA = "d7b009d97244ac1454f6ef44ed808ad5b9f8edab";
const SPRITE_SOURCE_BASE = `https://raw.githubusercontent.com/PokeAPI/sprites/${POKEAPI_SPRITES_SHA}/sprites/items`;

const OUTPUT_DIR = path.join(rootDir, "public", "sprites", "items");
const ELITE_FOUR_TEAMS_PATH = path.join(
  rootDir,
  "public",
  "data",
  "teams",
  "index.json"
);
const SRC_DATA_DIR = path.join(rootDir, "src", "data");
const CONCURRENCY_LIMIT = 12;

interface EliteFourTeamEntry {
  members?: { item?: string }[];
}

interface PickupRegionEntry {
  locations?: { items?: Record<string, string[]> }[];
}

interface RaidEntry {
  drops?: (string | null)[];
  mechanics?: { heldItem?: string | null };
}

const ITEM_SPLIT_OR_REGEX = /\s+or\s+/iu;
const ITEM_ALPHANUMERIC_REGEX = /[a-zA-Z0-9]/u;

function addItemName(slugs: Set<string>, rawItem: unknown): void {
  if (typeof rawItem !== "string") {
    return;
  }
  const trimmed = rawItem.trim();
  if (!trimmed) {
    return;
  }

  const parts = trimmed.split(ITEM_SPLIT_OR_REGEX);
  for (const part of parts) {
    const slug = formatItemNameForUrl(part);
    if (slug && ITEM_ALPHANUMERIC_REGEX.test(slug)) {
      slugs.add(slug);
    }
  }
}

function collectPickupItems(
  slugs: Set<string>,
  regions: PickupRegionEntry[]
): void {
  for (const region of regions) {
    for (const location of region.locations ?? []) {
      for (const categoryItems of Object.values(location.items ?? {})) {
        for (const item of categoryItems) {
          addItemName(slugs, item);
        }
      }
    }
  }
}

function collectRaidItems(slugs: Set<string>, raids: RaidEntry[]): void {
  for (const raid of raids) {
    addItemName(slugs, raid.mechanics?.heldItem);
    for (const drop of raid.drops ?? []) {
      addItemName(slugs, drop);
    }
  }
}

function collectItemsFromDataFile(
  slugs: Set<string>,
  fileName: string,
  data: unknown
): void {
  if (!Array.isArray(data)) {
    return;
  }
  if (fileName === "pickup.json") {
    collectPickupItems(slugs, data as PickupRegionEntry[]);
  } else if (fileName === "raids.json") {
    collectRaidItems(slugs, data as RaidEntry[]);
  }
}

function collectRequiredItemSlugs(): string[] {
  const slugs = new Set<string>();

  const eliteFourTeams = JSON.parse(
    fs.readFileSync(ELITE_FOUR_TEAMS_PATH, "utf8")
  ) as EliteFourTeamEntry[];
  for (const team of eliteFourTeams) {
    for (const member of team.members ?? []) {
      if (member) {
        addItemName(slugs, member.item);
      }
    }
  }

  for (const fileName of fs.readdirSync(SRC_DATA_DIR)) {
    if (fileName.endsWith(".json")) {
      const filePath = path.join(SRC_DATA_DIR, fileName);
      const data = JSON.parse(fs.readFileSync(filePath, "utf8")) as unknown;
      collectItemsFromDataFile(slugs, fileName, data);
    }
  }

  for (const build of pickupPokemonBuilds) {
    addItemName(slugs, build.item);
  }

  for (const ball of BALL_TYPES) {
    addItemName(slugs, ball.name);
  }

  return Array.from(slugs).sort((a, b) => a.localeCompare(b));
}

function toPokeApiItemFilename(slug: string): string {
  const ascii = slug
    .normalize("NFD")
    .replaceAll(/[\u0300-\u036f]/gu, "")
    .toLowerCase()
    .replaceAll("_", "-");
  return `${ascii}.png`;
}

function isValidPng(buffer: Buffer): boolean {
  return (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  );
}

async function downloadItemSprite(
  slug: string
): Promise<"downloaded" | "skipped" | "missing"> {
  const destPath = path.join(OUTPUT_DIR, `${slug}.png`);
  if (fs.existsSync(destPath)) {
    const stat = fs.statSync(destPath);
    if (stat.size > 0) {
      return "skipped";
    }
  }

  const remoteFile = toPokeApiItemFilename(slug);
  const url = `${SPRITE_SOURCE_BASE}/${remoteFile}`;
  const response = await fetch(url);
  if (response.status === 404) {
    return "missing";
  }
  if (!response.ok) {
    throw new Error(
      `HTTP ${response.status} ${response.statusText} for ${url}`
    );
  }

  const buffer = Buffer.from(await response.arrayBuffer());
  if (!isValidPng(buffer)) {
    throw new Error(
      `Invalid PNG payload received for item '${slug}' from ${url}`
    );
  }

  fs.writeFileSync(destPath, buffer);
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
  const slugs = collectRequiredItemSlugs();

  let downloaded = 0;
  let skipped = 0;
  const missing: string[] = [];
  const failures: { slug: string; error: string }[] = [];

  console.log(
    `🔄 Syncing ${slugs.length} item PNG sprites from PokeAPI/sprites@${POKEAPI_SPRITES_SHA.slice(0, 7)}...`
  );

  await runWithConcurrency(slugs, CONCURRENCY_LIMIT, async (slug) => {
    try {
      const result = await downloadItemSprite(slug);
      if (result === "downloaded") {
        downloaded += 1;
      } else if (result === "skipped") {
        skipped += 1;
      } else {
        missing.push(slug);
      }
    } catch (error) {
      failures.push({
        slug,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  });

  console.log(
    `✅ Item sprite sync complete: ${downloaded} downloaded, ${skipped} skipped (already present), ${missing.length} optional missing (404), ${failures.length} failed.`
  );

  if (missing.length > 0) {
    console.warn(
      `⚠️ Optional/PokéMMO-exclusive item sprites not available in PokeAPI/sprites: ${missing.join(", ")}`
    );
  }

  if (failures.length > 0) {
    for (const failure of failures) {
      console.error(`❌ Item '${failure.slug}': ${failure.error}`);
    }
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("❌ Fatal error during item sprite sync:", error);
  process.exit(1);
});
