/* eslint-disable no-console */
import fs from "node:fs";
import path from "node:path";

import {
  RawDumpMonster,
  RawDumpSkill,
  transformDumpMonsters,
  transformDumpSkills,
} from "../../src/utils/dumpTransformer";

/**
 * Transforms PokéMMO dump JSON files (`skills.json` and `monsters.json`) and
 * optionally replaces Firestore `moves` and `pokedex` collections.
 *
 * Usage:
 *   tsx --tsconfig ./tsconfig.app.json scripts/migrations/importDump.ts \
 *     --skills ./path/to/skills.json \
 *     --monsters ./path/to/monsters.json \
 *     [--dry-run]
 */
async function main() {
  const args = process.argv.slice(2);
  const getArg = (flag: string): string | undefined => {
    const idx = args.indexOf(flag);
    return idx !== -1 ? args[idx + 1] : undefined;
  };

  const skillsPath = getArg("--skills");
  const monstersPath = getArg("--monsters");
  const dryRun = args.includes("--dry-run");

  if (!skillsPath && !monstersPath) {
    console.error(
      "Usage: importDump.ts --skills <skills.json> --monsters <monsters.json> [--dry-run]"
    );
    process.exit(1);
  }

  if (skillsPath) {
    const resolved = path.resolve(skillsPath);
    const rawSkills = JSON.parse(
      fs.readFileSync(resolved, "utf8")
    ) as RawDumpSkill[];
    const moves = transformDumpSkills(rawSkills);
    console.log(`✅ Parsed ${moves.length} moves from ${resolved}`);

    if (!dryRun) {
      const { replaceAllMoves } =
        await import("../../src/firebase/services/movesService");
      const count = await replaceAllMoves(moves, (done, total) => {
        console.log(`  [moves] ${done}/${total}`);
      });
      console.log(`🚀 Replaced 'moves' collection (${count} moves + _summary)`);
    }
  }

  if (monstersPath) {
    const resolved = path.resolve(monstersPath);
    const rawMonsters = JSON.parse(
      fs.readFileSync(resolved, "utf8")
    ) as RawDumpMonster[];
    const pokemon = transformDumpMonsters(rawMonsters);
    console.log(`✅ Parsed ${pokemon.length} Pokémon from ${resolved}`);

    if (!dryRun) {
      const { replaceAllPokedex } =
        await import("../../src/firebase/services/pokedexService");
      const count = await replaceAllPokedex(pokemon, (done, total) => {
        console.log(`  [pokedex] ${done}/${total}`);
      });
      console.log(
        `🚀 Replaced 'pokedex' collection (${count} Pokémon + _summary)`
      );
    }
  }

  if (dryRun) {
    console.log("ℹ️ Dry-run complete. No Firestore writes performed.");
  }
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("importDump.ts")) {
  main().catch((error: unknown) => {
    console.error("❌ Import failed:", error);
    process.exit(1);
  });
}
