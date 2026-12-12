import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { z } from "zod";

import {
  BALL_TYPES,
  STATUS_CONDITIONS,
} from "../src/constants/calculatorConstants";
import { pickupPokemonBuilds } from "../src/constants/pickupBuilds";
import { standardPokemonList } from "../src/constants/standardPokemonList";
import { BossFightSchema } from "../src/types/bossFights";
import { PickupRegionSchema } from "../src/types/pickup";
import { MoveSchema, PokemonSchema } from "../src/types/pokemon";
import { RaidSchema } from "../src/types/raids";
import { SuperTrainerSchema } from "../src/types/superTrainers";
import { TeamSchema } from "../src/types/teams";
import { TrainerRerunDataSchema } from "../src/types/trainerRerun";
import { eliteFourMembers } from "../src/utils/eliteFourMembers";
import { FEATURE_CONFIG, type Feature } from "../src/utils/featureConfig";
import {
  getItemSpriteUrl,
  getSpriteUrlByName,
  variantIds,
} from "../src/utils/pokemonImageHelper";
import { pokemonRegions } from "../src/utils/regionData";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

export interface ValidationError {
  source: string;
  message: string;
}

export interface ValidateGameDataOptions {
  checkFileExists?: (relPath: string) => boolean;
  checkPokemonFileExists?: (id: number) => boolean;
  checkSpriteFileExists?: (relPath: string) => boolean;
  readJsonFile?: (relPath: string) => unknown;
  listPokemonFiles?: () => string[];
  featureConfig?: Record<string, Feature>;
  ballTypes?: { name: string; multiplier: number }[];
  statusConditions?: { name: string; multiplier: number; gradient: string }[];
  pokemonList?: string[];
}

function formatZodIssues(error: z.ZodError): string {
  return error.issues
    .slice(0, 5)
    .map((issue) => {
      const issuePath = issue.path.length > 0 ? issue.path.join(".") : "<root>";
      return `${issuePath}: ${issue.message}`;
    })
    .join("; ");
}

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/;
const OPTIONAL_ITEM_SPRITE_SLUGS = new Set(["Plain_Bitter_Seed"]);

export function validateGameDataRecords(
  options?: ValidateGameDataOptions
): ValidationError[] {
  const errors: ValidationError[] = [];

  function addError(source: string, message: string) {
    errors.push({ source, message });
  }

  const checkSpriteExists = (
    spriteUrl: string,
    source: string,
    label: string
  ) => {
    const fileName = spriteUrl.split("/").pop();
    if (!fileName) {
      addError(source, `Invalid sprite URL '${spriteUrl}' for ${label}`);
      return;
    }
    const spriteRelPath = `public/sprites/pokemon/${fileName}`;
    const exists = options?.checkSpriteFileExists
      ? options.checkSpriteFileExists(spriteRelPath)
      : fs.existsSync(path.join(rootDir, spriteRelPath));
    if (!exists) {
      addError(source, `Missing sprite file '${spriteRelPath}' for ${label}`);
    }
  };

  const checkItemSpriteExists = (itemName: string, source: string) => {
    const parts = itemName.split(/\s+or\s+/i);
    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;
      const spriteUrl = getItemSpriteUrl(trimmed);
      if (!spriteUrl) continue;
      const fileName = spriteUrl.split("/").pop();
      if (!fileName) continue;
      const slug = fileName.replace(/\.png$/, "");
      if (OPTIONAL_ITEM_SPRITE_SLUGS.has(slug)) continue;

      const spriteRelPath = `public/sprites/items/${fileName}`;
      const exists = options?.checkSpriteFileExists
        ? options.checkSpriteFileExists(spriteRelPath)
        : fs.existsSync(path.join(rootDir, spriteRelPath));
      if (!exists) {
        addError(
          source,
          `Missing item sprite file '${spriteRelPath}' for '${trimmed}'`
        );
      }
    }
  };

  function validateStringField(
    val: unknown,
    fieldName: string,
    source: string
  ): boolean {
    if (typeof val !== "string" || val.trim().length === 0) {
      addError(
        source,
        `Field '${fieldName}' must be a non-empty string, got: ${JSON.stringify(val)}`
      );
      return false;
    }
    return true;
  }

  // 1. Validazione Regioni
  const regionIds = new Set<string>();
  const regionNames = new Set<string>();
  for (const region of pokemonRegions) {
    const src = `pokemonRegions[${region.id || "unknown"}]`;
    if (validateStringField(region.id, "id", src)) {
      if (regionIds.has(region.id)) {
        addError(src, `Duplicate region ID detected: '${region.id}'`);
      }
      regionIds.add(region.id);
    }
    if (validateStringField(region.name, "name", src)) {
      if (regionNames.has(region.name)) {
        addError(src, `Duplicate region name detected: '${region.name}'`);
      }
      regionNames.add(region.name);
    }
    validateStringField(region.bgColor, "bgColor", src);
  }

  // 2. Validazione Membri Superquattro (Elite Four)
  for (const member of eliteFourMembers) {
    const src = `eliteFourMembers[${member.region} - ${member.name}]`;
    validateStringField(member.name, "name", src);
    validateStringField(member.region, "region", src);
    validateStringField(member.type, "type", src);
    if (validateStringField(member.image, "image", src)) {
      const exists = options?.checkFileExists
        ? options.checkFileExists(member.image)
        : fs.existsSync(path.join(rootDir, "public", "trainers", member.image));
      if (!exists) {
        addError(
          src,
          `Trainer image file does not exist in public/trainers/: '${member.image}'`
        );
      }
    }
  }

  // 3. Validazione pickupPokemonBuilds
  const pickupPokemonNames = new Set<string>();
  for (const build of pickupPokemonBuilds) {
    const src = `pickupPokemonBuilds[${build.name}]`;
    if (validateStringField(build.name, "name", src)) {
      if (pickupPokemonNames.has(build.name)) {
        addError(
          src,
          `Duplicate Pokemon build in pickupPokemonBuilds: '${build.name}'`
        );
      }
      pickupPokemonNames.add(build.name);

      const sprite = getSpriteUrlByName(build.name);
      if (!sprite) {
        addError(
          src,
          `Pokemon name '${build.name}' does not map to a valid sprite URL in pokemonImageHelper.`
        );
      } else {
        checkSpriteExists(sprite, src, `'${build.name}'`);
      }
    }

    if (build.item) {
      checkItemSpriteExists(build.item, src);
    }

    if (build.moves) {
      if (!Array.isArray(build.moves)) {
        addError(src, `Field 'moves' must be an array`);
      } else {
        for (const move of build.moves) {
          validateStringField(move, "move", src);
        }
      }
    }
  }

  // 5. Validazione FEATURE_CONFIG
  const targetFeatureConfig = options?.featureConfig ?? FEATURE_CONFIG;
  for (const [key, feature] of Object.entries(targetFeatureConfig)) {
    const src = `FEATURE_CONFIG[${key}]`;
    validateStringField(feature.title, "title", src);
    validateStringField(feature.description, "description", src);

    if (validateStringField(feature.link, "link", src)) {
      if (!feature.link.startsWith("/")) {
        addError(
          src,
          `Field 'link' must start with '/', got: '${feature.link}'`
        );
      }
    }

    if (validateStringField(feature.color, "color", src)) {
      if (!HEX_COLOR_REGEX.test(feature.color)) {
        addError(
          src,
          `Field 'color' must be a valid 6-character hex string (#RRGGBB), got: '${feature.color}'`
        );
      }
    }

    if (feature.icon === null || feature.icon === undefined) {
      addError(
        src,
        `Field 'icon' must be defined, got: ${String(feature.icon)}`
      );
    }
  }

  // 6. Validazione BALL_TYPES & STATUS_CONDITIONS
  const targetBallTypes = options?.ballTypes ?? BALL_TYPES;
  for (const ball of targetBallTypes) {
    const src = `BALL_TYPES[${ball.name || "unknown"}]`;
    if (validateStringField(ball.name, "name", src)) {
      checkItemSpriteExists(ball.name, src);
    }
    if (
      typeof ball.multiplier !== "number" ||
      Number.isNaN(ball.multiplier) ||
      ball.multiplier < 1
    ) {
      addError(
        src,
        `Field 'multiplier' must be a number >= 1, got: ${ball.multiplier}`
      );
    }
  }

  const targetStatusConditions = options?.statusConditions ?? STATUS_CONDITIONS;
  for (const status of targetStatusConditions) {
    const src = `STATUS_CONDITIONS[${status.name || "unknown"}]`;
    validateStringField(status.name, "name", src);
    if (
      typeof status.multiplier !== "number" ||
      Number.isNaN(status.multiplier) ||
      status.multiplier < 1
    ) {
      addError(
        src,
        `Field 'multiplier' must be a number >= 1, got: ${status.multiplier}`
      );
    }
    validateStringField(status.gradient, "gradient", src);
  }

  // 7. Validazione standardPokemonList
  const targetPokemonList = options?.pokemonList ?? standardPokemonList;
  const listSrc = "standardPokemonList";
  if (!Array.isArray(targetPokemonList) || targetPokemonList.length < 600) {
    addError(
      listSrc,
      `standardPokemonList must be an array with at least 600 elements, got: ${
        Array.isArray(targetPokemonList)
          ? targetPokemonList.length
          : typeof targetPokemonList
      }`
    );
  } else {
    const uniquePokemon = new Set(targetPokemonList);
    if (uniquePokemon.size !== targetPokemonList.length) {
      addError(
        listSrc,
        `standardPokemonList contains duplicate entries (total: ${targetPokemonList.length}, unique: ${uniquePokemon.size})`
      );
    }

    for (const name of targetPokemonList) {
      validateStringField(name, "pokemon", listSrc);
    }
  }

  // 8. Validazione dataset JSON statici con schemi Zod
  const readJson = (
    relPath: string
  ): { ok: true; data: unknown } | { ok: false } => {
    try {
      const data = options?.readJsonFile
        ? options.readJsonFile(relPath)
        : (JSON.parse(
            fs.readFileSync(path.join(rootDir, relPath), "utf8")
          ) as unknown);
      return { ok: true, data };
    } catch (error) {
      addError(
        relPath,
        `Failed to read or parse JSON: ${
          error instanceof Error ? error.message : String(error)
        }`
      );
      return { ok: false };
    }
  };

  const validateJsonWithSchema = <T>(
    relPath: string,
    schema: z.ZodType<T>
  ): T | null => {
    const readResult = readJson(relPath);
    if (!readResult.ok) {
      return null;
    }
    const parsed = schema.safeParse(readResult.data);
    if (!parsed.success) {
      addError(
        relPath,
        `Schema validation failed: ${formatZodIssues(parsed.error)}`
      );
      return null;
    }
    return parsed.data;
  };

  const pokedexSummary = validateJsonWithSchema(
    "public/data/pokedex-summary.json",
    z.array(PokemonSchema)
  );

  const summaryNames = new Set<string>();
  const summaryIdByName = new Map<string, number>();
  if (pokedexSummary) {
    for (const pokemon of pokedexSummary) {
      summaryNames.add(pokemon.name);
      summaryIdByName.set(pokemon.name, pokemon.id);
      const pokemonRelPath = `public/data/pokemon/${pokemon.id}.json`;
      const pokemonFileExists = options?.checkPokemonFileExists
        ? options.checkPokemonFileExists(pokemon.id)
        : fs.existsSync(path.join(rootDir, pokemonRelPath));
      if (!pokemonFileExists) {
        addError(
          "public/data/pokedex-summary.json",
          `Missing Pokemon detail file: ${pokemonRelPath}`
        );
      }

      const sprite = getSpriteUrlByName(pokemon.name);
      if (!sprite) {
        addError(
          "public/data/pokedex-summary.json",
          `Pokemon '${pokemon.name}' does not map to a valid sprite URL in pokemonImageHelper.`
        );
      } else {
        checkSpriteExists(
          sprite,
          "public/data/pokedex-summary.json",
          `'${pokemon.name}'`
        );
      }
    }

    if (Array.isArray(targetPokemonList)) {
      for (let i = 0; i < targetPokemonList.length; i++) {
        const name = targetPokemonList[i];
        if (typeof name !== "string") continue;
        const foundId = summaryIdByName.get(name);
        if (foundId === undefined) {
          addError(
            listSrc,
            `Pokemon '${name}' in standardPokemonList is missing from public/data/pokedex-summary.json`
          );
        } else if (foundId !== i + 1) {
          addError(
            listSrc,
            `Positional parity mismatch at index ${i} ('${name}'): expected id ${i + 1}, found ${foundId}`
          );
        }
      }
    }
  }

  const pokemonDir = path.join(rootDir, "public", "data", "pokemon");
  const pokemonFiles = options?.listPokemonFiles
    ? options.listPokemonFiles()
    : fs
        .readdirSync(pokemonDir)
        .filter((file) => file.endsWith(".json"))
        .sort();

  for (const file of pokemonFiles) {
    validateJsonWithSchema(`public/data/pokemon/${file}`, PokemonSchema);
  }

  const movesData = validateJsonWithSchema(
    "public/data/moves.json",
    z.array(MoveSchema)
  );
  const moveNames = new Set<string>();
  if (movesData) {
    for (const move of movesData) {
      moveNames.add(move.name);
    }
  }

  const isValidPokemonName = (name: string): boolean => {
    return summaryNames.has(name) || getSpriteUrlByName(name) !== null;
  };

  const isValidMoveName = (move: string): boolean => {
    if (moveNames.has(move)) return true;
    if (move.startsWith("Hidden Power ") && moveNames.has("Hidden Power")) {
      return true;
    }
    return false;
  };

  if (movesData) {
    for (const build of pickupPokemonBuilds) {
      if (Array.isArray(build.moves)) {
        const src = `pickupPokemonBuilds[${build.name}]`;
        for (const move of build.moves) {
          if (
            typeof move === "string" &&
            move.trim() &&
            !isValidMoveName(move)
          ) {
            addError(
              src,
              `Move '${move}' in pickupPokemonBuilds is missing from public/data/moves.json`
            );
          }
        }
      }
    }
  }

  const eliteFourTeams = validateJsonWithSchema(
    "public/data/eliteFourTeams.json",
    z.array(TeamSchema)
  );
  if (eliteFourTeams && pokedexSummary) {
    for (const team of eliteFourTeams) {
      const teamSrc = `public/data/eliteFourTeams.json[${team.name}]`;
      for (const member of team.members) {
        if (member?.item?.trim()) {
          checkItemSpriteExists(member.item, teamSrc);
        }
        if (!member?.name.trim()) continue;
        if (!isValidPokemonName(member.name)) {
          addError(
            teamSrc,
            `Pokemon '${member.name}' in members is missing from pokedex-summary.json and pokemonImageHelper`
          );
        }
        if (movesData) {
          for (const move of member.moves) {
            if (!move.trim()) continue;
            if (!isValidMoveName(move)) {
              addError(
                teamSrc,
                `Move '${move}' for member '${member.name}' is missing from public/data/moves.json`
              );
            }
          }
        }
      }

      if (team.strategies) {
        for (const [memberName, enemies] of Object.entries(team.strategies)) {
          for (const enemyName of Object.keys(enemies)) {
            if (!isValidPokemonName(enemyName)) {
              addError(
                teamSrc,
                `Enemy Pokemon '${enemyName}' in strategies[${memberName}] is missing from pokedex-summary.json and pokemonImageHelper`
              );
            }
          }
        }
      }

      if (team.enemyPools) {
        for (const [poolKey, poolNames] of Object.entries(team.enemyPools)) {
          for (const enemyName of poolNames) {
            if (!isValidPokemonName(enemyName)) {
              addError(
                teamSrc,
                `Enemy Pokemon '${enemyName}' in enemyPools[${poolKey}] is missing from pokedex-summary.json and pokemonImageHelper`
              );
            }
          }
        }
      }
    }
  }

  const bossFights = validateJsonWithSchema(
    "src/data/bossFights.json",
    z.array(BossFightSchema)
  );
  if (bossFights && pokedexSummary) {
    for (const boss of bossFights) {
      const bossSrc = `src/data/bossFights.json[${boss.name}]`;
      for (const [teamKey, team] of Object.entries(boss.teams)) {
        for (const pokemonName of team.pokemonNames) {
          if (!isValidPokemonName(pokemonName)) {
            addError(
              bossSrc,
              `Pokemon '${pokemonName}' in teams[${teamKey}].pokemonNames is missing from pokedex-summary.json and pokemonImageHelper`
            );
          }
        }
        for (const pokemonName of Object.keys(team.pokemonStrategies)) {
          if (!isValidPokemonName(pokemonName)) {
            addError(
              bossSrc,
              `Pokemon '${pokemonName}' in teams[${teamKey}].pokemonStrategies is missing from pokedex-summary.json and pokemonImageHelper`
            );
          }
        }
      }
    }
  }

  const pickupRegions = validateJsonWithSchema(
    "src/data/pickup.json",
    z.array(PickupRegionSchema)
  );
  if (pickupRegions) {
    for (const region of pickupRegions) {
      for (const location of region.locations) {
        const locSrc = `src/data/pickup.json[${region.name} - ${location.name}]`;
        for (const categoryItems of Object.values(location.items)) {
          if (!Array.isArray(categoryItems)) continue;
          for (const item of categoryItems) {
            if (typeof item === "string" && item.trim()) {
              checkItemSpriteExists(item, locSrc);
            }
          }
        }
      }
    }
  }

  const raids = validateJsonWithSchema(
    "src/data/raids.json",
    z.array(RaidSchema)
  );
  if (raids && pokedexSummary) {
    for (const raid of raids) {
      const raidSrc = `src/data/raids.json[${raid.name}]`;
      if (!isValidPokemonName(raid.name)) {
        addError(
          raidSrc,
          `Raid Pokemon '${raid.name}' is missing from pokedex-summary.json and pokemonImageHelper`
        );
      }
      if (raid.mechanics?.heldItem) {
        checkItemSpriteExists(raid.mechanics.heldItem, raidSrc);
      }
    }
  }

  const superTrainers = validateJsonWithSchema(
    "src/data/superTrainers.json",
    z.array(SuperTrainerSchema)
  );
  if (superTrainers && pokedexSummary) {
    for (const trainer of superTrainers) {
      const trainerSrc = `src/data/superTrainers.json[${trainer.name}]`;
      for (const [teamKey, team] of Object.entries(trainer.teams)) {
        for (const pokemonName of team.pokemonNames) {
          if (!isValidPokemonName(pokemonName)) {
            addError(
              trainerSrc,
              `Pokemon '${pokemonName}' in teams[${teamKey}].pokemonNames is missing from pokedex-summary.json and pokemonImageHelper`
            );
          }
        }
        for (const pokemonName of Object.keys(team.pokemonStrategies)) {
          if (!isValidPokemonName(pokemonName)) {
            addError(
              trainerSrc,
              `Pokemon '${pokemonName}' in teams[${teamKey}].pokemonStrategies is missing from pokedex-summary.json and pokemonImageHelper`
            );
          }
        }
      }
    }
  }

  validateJsonWithSchema("src/data/trainerRerun.json", TrainerRerunDataSchema);

  // 9. Validazione sprite per tutte le varianti in variantIds
  for (const [variantName, variantId] of Object.entries(variantIds)) {
    const spriteRelPath = `public/sprites/pokemon/${variantId}.svg`;
    const exists = options?.checkSpriteFileExists
      ? options.checkSpriteFileExists(spriteRelPath)
      : fs.existsSync(path.join(rootDir, spriteRelPath));
    if (!exists) {
      addError(
        `variantIds[${variantName}]`,
        `Missing sprite file '${spriteRelPath}' for variant '${variantName}'`
      );
    }
  }

  return errors;
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("validateGameData.ts")) {
  console.log("🔍 Avvio validazione programmaticità dati di gioco...\n");
  console.log("➡️ Validazione pokemonRegions...");
  console.log("➡️ Validazione eliteFourMembers...");
  console.log("➡️ Validazione pickupPokemonBuilds...");
  console.log("➡️ Validazione FEATURE_CONFIG...");
  console.log("➡️ Validazione BALL_TYPES & STATUS_CONDITIONS...");
  console.log("➡️ Validazione standardPokemonList...");
  console.log("➡️ Validazione dataset JSON statici (Zod & parità Pokédex)...");

  const errors = validateGameDataRecords();

  console.log("\n========================================");
  console.log("📊 REPORT VALIDAZIONE INTEGRITÀ DATI");
  console.log("========================================");

  if (errors.length > 0) {
    console.error(`❌ Trovati ${errors.length} errori di integrità:`);
    for (const err of errors) {
      console.error(`  - [${err.source}] ${err.message}`);
    }
    console.error(`\n❌ Validazione FALLITA.`);
    process.exit(1);
  } else {
    console.log(
      "✨ Integrità referenziale dei dati di gioco verificata con successo.\n"
    );
    process.exit(0);
  }
}
