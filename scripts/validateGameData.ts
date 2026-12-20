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

interface ValidationError {
  source: string;
  message: string;
}

interface ValidateGameDataOptions {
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

const HEX_COLOR_REGEX = /^#[0-9a-fA-F]{6}$/u;
const ITEM_SPLIT_OR_REGEX = /\s+or\s+/iu;
const PNG_EXTENSION_REGEX = /\.png$/u;
const OPTIONAL_ITEM_SPRITE_SLUGS = new Set(["Plain_Bitter_Seed"]);

interface ValidatorContext {
  options?: ValidateGameDataOptions | undefined;
  addError: (source: string, message: string) => void;
  checkSpriteExists: (spriteUrl: string, source: string, label: string) => void;
  checkItemSpriteExists: (itemName: string, source: string) => void;
  validateStringField: (
    val: unknown,
    fieldName: string,
    source: string
  ) => boolean;
  readJson: (relPath: string) => { ok: true; data: unknown } | { ok: false };
  validateJsonWithSchema: <T>(
    relPath: string,
    schema: z.ZodType<T>
  ) => T | null;
}

function createValidatorContext(
  errors: ValidationError[],
  options?: ValidateGameDataOptions
): ValidatorContext {
  const addError = (source: string, message: string) => {
    errors.push({ source, message });
  };

  const checkSpriteFile = (relPath: string): boolean =>
    options?.checkSpriteFileExists
      ? options.checkSpriteFileExists(relPath)
      : fs.existsSync(path.join(rootDir, relPath));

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
    if (!checkSpriteFile(spriteRelPath)) {
      addError(source, `Missing sprite file '${spriteRelPath}' for ${label}`);
    }
  };

  const checkSingleItemPart = (part: string, source: string) => {
    const trimmed = part.trim();
    const spriteUrl = trimmed ? getItemSpriteUrl(trimmed) : null;
    const fileName = spriteUrl ? spriteUrl.split("/").pop() : undefined;
    const slug = fileName ? fileName.replace(PNG_EXTENSION_REGEX, "") : "";
    if (!fileName || OPTIONAL_ITEM_SPRITE_SLUGS.has(slug)) {
      return;
    }
    const spriteRelPath = `public/sprites/items/${fileName}`;
    if (!checkSpriteFile(spriteRelPath)) {
      addError(
        source,
        `Missing item sprite file '${spriteRelPath}' for '${trimmed}'`
      );
    }
  };

  const checkItemSpriteExists = (itemName: string, source: string) => {
    for (const part of itemName.split(ITEM_SPLIT_OR_REGEX)) {
      checkSingleItemPart(part, source);
    }
  };

  const validateStringField = (
    val: unknown,
    fieldName: string,
    source: string
  ): boolean => {
    if (typeof val !== "string" || val.trim().length === 0) {
      addError(
        source,
        `Field '${fieldName}' must be a non-empty string, got: ${JSON.stringify(val)}`
      );
      return false;
    }
    return true;
  };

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

  return {
    options,
    addError,
    checkSpriteExists,
    checkItemSpriteExists,
    validateStringField,
    readJson,
    validateJsonWithSchema,
  };
}

function validateRegions(ctx: ValidatorContext): void {
  const regionIds = new Set<string>();
  const regionNames = new Set<string>();
  for (const region of pokemonRegions) {
    const src = `pokemonRegions[${region.id || "unknown"}]`;
    if (ctx.validateStringField(region.id, "id", src)) {
      if (regionIds.has(region.id)) {
        ctx.addError(src, `Duplicate region ID detected: '${region.id}'`);
      }
      regionIds.add(region.id);
    }
    if (ctx.validateStringField(region.name, "name", src)) {
      if (regionNames.has(region.name)) {
        ctx.addError(src, `Duplicate region name detected: '${region.name}'`);
      }
      regionNames.add(region.name);
    }
    ctx.validateStringField(region.bgColor, "bgColor", src);
  }
}

function validateEliteFourMemberList(ctx: ValidatorContext): void {
  for (const member of eliteFourMembers) {
    const src = `eliteFourMembers[${member.region} - ${member.name}]`;
    ctx.validateStringField(member.name, "name", src);
    ctx.validateStringField(member.region, "region", src);
    ctx.validateStringField(member.type, "type", src);
    if (ctx.validateStringField(member.image, "image", src)) {
      const exists = ctx.options?.checkFileExists
        ? ctx.options.checkFileExists(member.image)
        : fs.existsSync(path.join(rootDir, "public", "trainers", member.image));
      if (!exists) {
        ctx.addError(
          src,
          `Trainer image file does not exist in public/trainers/: '${member.image}'`
        );
      }
    }
  }
}

function validateSinglePickupBuild(
  ctx: ValidatorContext,
  build: { name: string; item?: string | undefined; moves?: unknown },
  seenNames: Set<string>
): void {
  const src = `pickupPokemonBuilds[${build.name}]`;
  if (ctx.validateStringField(build.name, "name", src)) {
    if (seenNames.has(build.name)) {
      ctx.addError(
        src,
        `Duplicate Pokemon build in pickupPokemonBuilds: '${build.name}'`
      );
    }
    seenNames.add(build.name);
    const sprite = getSpriteUrlByName(build.name);
    if (sprite) {
      ctx.checkSpriteExists(sprite, src, `'${build.name}'`);
    } else {
      ctx.addError(
        src,
        `Pokemon name '${build.name}' does not map to a valid sprite URL in pokemonImageHelper.`
      );
    }
  }
  if (build.item) {
    ctx.checkItemSpriteExists(build.item, src);
  }
  if (build.moves !== undefined) {
    if (Array.isArray(build.moves)) {
      for (const move of build.moves) {
        ctx.validateStringField(move, "move", src);
      }
    } else {
      ctx.addError(src, "Field 'moves' must be an array");
    }
  }
}

function validatePickupBuilds(ctx: ValidatorContext): void {
  const seenNames = new Set<string>();
  for (const build of pickupPokemonBuilds) {
    validateSinglePickupBuild(ctx, build, seenNames);
  }
}

function validateFeatureConfigEntries(ctx: ValidatorContext): void {
  const targetFeatureConfig = ctx.options?.featureConfig ?? FEATURE_CONFIG;
  for (const [key, feature] of Object.entries(targetFeatureConfig)) {
    const src = `FEATURE_CONFIG[${key}]`;
    ctx.validateStringField(feature.title, "title", src);
    ctx.validateStringField(feature.description, "description", src);
    if (
      ctx.validateStringField(feature.link, "link", src) &&
      !feature.link.startsWith("/")
    ) {
      ctx.addError(
        src,
        `Field 'link' must start with '/', got: '${feature.link}'`
      );
    }
    if (
      ctx.validateStringField(feature.color, "color", src) &&
      !HEX_COLOR_REGEX.test(feature.color)
    ) {
      ctx.addError(
        src,
        `Field 'color' must be a valid 6-character hex string (#RRGGBB), got: '${feature.color}'`
      );
    }
    if (feature.icon === null || feature.icon === undefined) {
      ctx.addError(
        src,
        `Field 'icon' must be defined, got: ${String(feature.icon)}`
      );
    }
  }
}

function validateMultiplierField(
  ctx: ValidatorContext,
  multiplier: unknown,
  src: string
): void {
  if (
    typeof multiplier !== "number" ||
    Number.isNaN(multiplier) ||
    multiplier < 1
  ) {
    ctx.addError(
      src,
      `Field 'multiplier' must be a number >= 1, got: ${String(multiplier)}`
    );
  }
}

function validateCalculatorConstants(ctx: ValidatorContext): void {
  for (const ball of ctx.options?.ballTypes ?? BALL_TYPES) {
    const src = `BALL_TYPES[${ball.name || "unknown"}]`;
    if (ctx.validateStringField(ball.name, "name", src)) {
      ctx.checkItemSpriteExists(ball.name, src);
    }
    validateMultiplierField(ctx, ball.multiplier, src);
  }
  for (const status of ctx.options?.statusConditions ?? STATUS_CONDITIONS) {
    const src = `STATUS_CONDITIONS[${status.name || "unknown"}]`;
    ctx.validateStringField(status.name, "name", src);
    validateMultiplierField(ctx, status.multiplier, src);
    ctx.validateStringField(status.gradient, "gradient", src);
  }
}

function validateStandardListBasics(
  ctx: ValidatorContext,
  targetPokemonList: readonly string[]
): void {
  const listSrc = "standardPokemonList";
  if (!Array.isArray(targetPokemonList) || targetPokemonList.length < 600) {
    ctx.addError(
      listSrc,
      `standardPokemonList must be an array with at least 600 elements, got: ${
        Array.isArray(targetPokemonList)
          ? targetPokemonList.length
          : typeof targetPokemonList
      }`
    );
    return;
  }
  const uniquePokemon = new Set(targetPokemonList);
  if (uniquePokemon.size !== targetPokemonList.length) {
    ctx.addError(
      listSrc,
      `standardPokemonList contains duplicate entries (total: ${targetPokemonList.length}, unique: ${uniquePokemon.size})`
    );
  }
  for (const name of targetPokemonList) {
    ctx.validateStringField(name, "pokemon", listSrc);
  }
}

function validateStandardListParity(
  ctx: ValidatorContext,
  targetPokemonList: readonly string[],
  summaryIdByName: Map<string, number>
): void {
  if (!Array.isArray(targetPokemonList)) {
    return;
  }
  const listSrc = "standardPokemonList";
  for (let i = 0; i < targetPokemonList.length; i += 1) {
    const name = targetPokemonList[i];
    if (typeof name === "string") {
      const foundId = summaryIdByName.get(name);
      if (foundId === undefined) {
        ctx.addError(
          listSrc,
          `Pokemon '${name}' in standardPokemonList is missing from public/data/pokedex-summary.json`
        );
      } else if (foundId !== i + 1) {
        ctx.addError(
          listSrc,
          `Positional parity mismatch at index ${i} ('${name}'): expected id ${i + 1}, found ${foundId}`
        );
      }
    }
  }
}

function validatePokedexSummaryEntries(
  ctx: ValidatorContext,
  pokedexSummary: z.infer<typeof PokemonSchema>[],
  targetPokemonList: readonly string[]
): Set<string> {
  const summaryNames = new Set<string>();
  const summaryIdByName = new Map<string, number>();
  for (const pokemon of pokedexSummary) {
    summaryNames.add(pokemon.name);
    summaryIdByName.set(pokemon.name, pokemon.id);
    const pokemonRelPath = `public/data/pokemon/${pokemon.id}.json`;
    const pokemonFileExists = ctx.options?.checkPokemonFileExists
      ? ctx.options.checkPokemonFileExists(pokemon.id)
      : fs.existsSync(path.join(rootDir, pokemonRelPath));
    if (!pokemonFileExists) {
      ctx.addError(
        "public/data/pokedex-summary.json",
        `Missing Pokemon detail file: ${pokemonRelPath}`
      );
    }
    const sprite = getSpriteUrlByName(pokemon.name);
    if (sprite) {
      ctx.checkSpriteExists(
        sprite,
        "public/data/pokedex-summary.json",
        `'${pokemon.name}'`
      );
    } else {
      ctx.addError(
        "public/data/pokedex-summary.json",
        `Pokemon '${pokemon.name}' does not map to a valid sprite URL in pokemonImageHelper.`
      );
    }
  }
  validateStandardListParity(ctx, targetPokemonList, summaryIdByName);
  return summaryNames;
}

function validatePickupMoves(
  ctx: ValidatorContext,
  isValidMoveName: (move: string) => boolean
): void {
  for (const build of pickupPokemonBuilds) {
    if (Array.isArray(build.moves)) {
      const src = `pickupPokemonBuilds[${build.name}]`;
      for (const move of build.moves) {
        if (typeof move === "string" && move.trim() && !isValidMoveName(move)) {
          ctx.addError(
            src,
            `Move '${move}' in pickupPokemonBuilds is missing from public/data/moves.json`
          );
        }
      }
    }
  }
}

interface TeamValidationDeps {
  ctx: ValidatorContext;
  hasMovesData: boolean;
  isValidPokemonName: (name: string) => boolean;
  isValidMoveName: (move: string) => boolean;
}

function validateMemberMoves(
  deps: TeamValidationDeps,
  memberName: string,
  moves: string[],
  teamSrc: string
): void {
  if (!deps.hasMovesData) {
    return;
  }
  for (const move of moves) {
    if (move.trim() && !deps.isValidMoveName(move)) {
      deps.ctx.addError(
        teamSrc,
        `Move '${move}' for member '${memberName}' is missing from public/data/moves.json`
      );
    }
  }
}

function validateTeamMembers(
  deps: TeamValidationDeps,
  team: z.infer<typeof TeamSchema>,
  teamSrc: string
): void {
  for (const member of team.members) {
    if (member?.item?.trim()) {
      deps.ctx.checkItemSpriteExists(member.item, teamSrc);
    }
    if (member?.name.trim()) {
      if (!deps.isValidPokemonName(member.name)) {
        deps.ctx.addError(
          teamSrc,
          `Pokemon '${member.name}' in members is missing from pokedex-summary.json and pokemonImageHelper`
        );
      }
      validateMemberMoves(deps, member.name, member.moves, teamSrc);
    }
  }
}

function validateStrategyEnemyRefs(
  deps: TeamValidationDeps,
  strategies: Record<string, Record<string, unknown>>,
  teamSrc: string
): void {
  for (const [memberName, enemies] of Object.entries(strategies)) {
    for (const enemyName of Object.keys(enemies)) {
      if (!deps.isValidPokemonName(enemyName)) {
        deps.ctx.addError(
          teamSrc,
          `Enemy Pokemon '${enemyName}' in strategies[${memberName}] is missing from pokedex-summary.json and pokemonImageHelper`
        );
      }
    }
  }
}

function validatePoolEnemyRefs(
  deps: TeamValidationDeps,
  enemyPools: Record<string, string[]>,
  teamSrc: string
): void {
  for (const [poolKey, poolNames] of Object.entries(enemyPools)) {
    for (const enemyName of poolNames) {
      if (!deps.isValidPokemonName(enemyName)) {
        deps.ctx.addError(
          teamSrc,
          `Enemy Pokemon '${enemyName}' in enemyPools[${poolKey}] is missing from pokedex-summary.json and pokemonImageHelper`
        );
      }
    }
  }
}

function validateEliteFourTeamRefs(
  deps: TeamValidationDeps,
  eliteFourTeams: z.infer<typeof TeamSchema>[]
): void {
  for (const team of eliteFourTeams) {
    const teamSrc = `public/data/eliteFourTeams.json[${team.name}]`;
    validateTeamMembers(deps, team, teamSrc);
    validateStrategyEnemyRefs(deps, team.strategies ?? {}, teamSrc);
    validatePoolEnemyRefs(deps, team.enemyPools ?? {}, teamSrc);
  }
}

interface NameListValidation {
  ctx: ValidatorContext;
  names: string[];
  entrySrc: string;
  fieldLabel: string;
  isValidPokemonName: (name: string) => boolean;
}

function validatePokemonNameList({
  ctx,
  names,
  entrySrc,
  fieldLabel,
  isValidPokemonName,
}: NameListValidation): void {
  for (const pokemonName of names) {
    if (!isValidPokemonName(pokemonName)) {
      ctx.addError(
        entrySrc,
        `Pokemon '${pokemonName}' in ${fieldLabel} is missing from pokedex-summary.json and pokemonImageHelper`
      );
    }
  }
}

function validateNamedTeamDataset(
  ctx: ValidatorContext,
  sourcePrefix: string,
  entries: {
    name: string;
    teams: Record<
      string,
      { pokemonNames: string[]; pokemonStrategies: Record<string, unknown> }
    >;
  }[],
  isValidPokemonName: (name: string) => boolean
): void {
  for (const entry of entries) {
    const entrySrc = `${sourcePrefix}[${entry.name}]`;
    for (const [teamKey, team] of Object.entries(entry.teams)) {
      validatePokemonNameList({
        ctx,
        names: team.pokemonNames,
        entrySrc,
        fieldLabel: `teams[${teamKey}].pokemonNames`,
        isValidPokemonName,
      });
      validatePokemonNameList({
        ctx,
        names: Object.keys(team.pokemonStrategies),
        entrySrc,
        fieldLabel: `teams[${teamKey}].pokemonStrategies`,
        isValidPokemonName,
      });
    }
  }
}

function validatePickupCategoryItems(
  ctx: ValidatorContext,
  categoryItems: unknown,
  locSrc: string
): void {
  if (!Array.isArray(categoryItems)) {
    return;
  }
  for (const item of categoryItems) {
    if (typeof item === "string" && item.trim()) {
      ctx.checkItemSpriteExists(item, locSrc);
    }
  }
}

function validatePickupItemsData(
  ctx: ValidatorContext,
  pickupRegions: z.infer<typeof PickupRegionSchema>[]
): void {
  for (const region of pickupRegions) {
    for (const location of region.locations) {
      const locSrc = `src/data/pickup.json[${region.name} - ${location.name}]`;
      for (const categoryItems of Object.values(location.items)) {
        validatePickupCategoryItems(ctx, categoryItems, locSrc);
      }
    }
  }
}

function validateRaidsData(
  ctx: ValidatorContext,
  raids: z.infer<typeof RaidSchema>[],
  isValidPokemonName: (name: string) => boolean
): void {
  for (const raid of raids) {
    const raidSrc = `src/data/raids.json[${raid.name}]`;
    if (!isValidPokemonName(raid.name)) {
      ctx.addError(
        raidSrc,
        `Raid Pokemon '${raid.name}' is missing from pokedex-summary.json and pokemonImageHelper`
      );
    }
    if (raid.mechanics?.heldItem) {
      ctx.checkItemSpriteExists(raid.mechanics.heldItem, raidSrc);
    }
  }
}

function validateVariantSprites(
  ctx: ValidatorContext,
  options?: ValidateGameDataOptions
): void {
  for (const [variantName, variantId] of Object.entries(variantIds)) {
    const spriteRelPath = `public/sprites/pokemon/${variantId}.svg`;
    const exists = options?.checkSpriteFileExists
      ? options.checkSpriteFileExists(spriteRelPath)
      : fs.existsSync(path.join(rootDir, spriteRelPath));
    if (!exists) {
      ctx.addError(
        `variantIds[${variantName}]`,
        `Missing sprite file '${spriteRelPath}' for variant '${variantName}'`
      );
    }
  }
}

function validatePokemonDetailFiles(
  ctx: ValidatorContext,
  options?: ValidateGameDataOptions
): void {
  const pokemonDir = path.join(rootDir, "public", "data", "pokemon");
  const pokemonFiles = options?.listPokemonFiles
    ? options.listPokemonFiles()
    : fs
        .readdirSync(pokemonDir)
        .filter((file) => file.endsWith(".json"))
        .sort();
  for (const file of pokemonFiles) {
    ctx.validateJsonWithSchema(`public/data/pokemon/${file}`, PokemonSchema);
  }
}

function validateGameDataRecords(
  options?: ValidateGameDataOptions
): ValidationError[] {
  const errors: ValidationError[] = [];
  const ctx = createValidatorContext(errors, options);
  const targetPokemonList = options?.pokemonList ?? standardPokemonList;

  validateRegions(ctx);
  validateEliteFourMemberList(ctx);
  validatePickupBuilds(ctx);
  validateFeatureConfigEntries(ctx);
  validateCalculatorConstants(ctx);
  validateStandardListBasics(ctx, targetPokemonList);

  const pokedexSummary = ctx.validateJsonWithSchema(
    "public/data/pokedex-summary.json",
    z.array(PokemonSchema)
  );
  const summaryNames = pokedexSummary
    ? validatePokedexSummaryEntries(ctx, pokedexSummary, targetPokemonList)
    : new Set<string>();

  validatePokemonDetailFiles(ctx, options);

  const movesData = ctx.validateJsonWithSchema(
    "public/data/moves.json",
    z.array(MoveSchema)
  );
  const moveNames = new Set((movesData ?? []).map((move) => move.name));
  const isValidPokemonName = (name: string): boolean =>
    summaryNames.has(name) || getSpriteUrlByName(name) !== null;
  const isValidMoveName = (move: string): boolean =>
    moveNames.has(move) ||
    (move.startsWith("Hidden Power ") && moveNames.has("Hidden Power"));

  if (movesData) {
    validatePickupMoves(ctx, isValidMoveName);
  }

  const eliteFourTeams = ctx.validateJsonWithSchema(
    "public/data/eliteFourTeams.json",
    z.array(TeamSchema)
  );
  if (eliteFourTeams && pokedexSummary) {
    validateEliteFourTeamRefs(
      {
        ctx,
        hasMovesData: Boolean(movesData),
        isValidPokemonName,
        isValidMoveName,
      },
      eliteFourTeams
    );
  }

  const bossFights = ctx.validateJsonWithSchema(
    "src/data/bossFights.json",
    z.array(BossFightSchema)
  );
  if (bossFights && pokedexSummary) {
    validateNamedTeamDataset(
      ctx,
      "src/data/bossFights.json",
      bossFights,
      isValidPokemonName
    );
  }

  const pickupRegions = ctx.validateJsonWithSchema(
    "src/data/pickup.json",
    z.array(PickupRegionSchema)
  );
  if (pickupRegions) {
    validatePickupItemsData(ctx, pickupRegions);
  }

  const raids = ctx.validateJsonWithSchema(
    "src/data/raids.json",
    z.array(RaidSchema)
  );
  if (raids && pokedexSummary) {
    validateRaidsData(ctx, raids, isValidPokemonName);
  }

  const superTrainers = ctx.validateJsonWithSchema(
    "src/data/superTrainers.json",
    z.array(SuperTrainerSchema)
  );
  if (superTrainers && pokedexSummary) {
    validateNamedTeamDataset(
      ctx,
      "src/data/superTrainers.json",
      superTrainers,
      isValidPokemonName
    );
  }

  ctx.validateJsonWithSchema(
    "src/data/trainerRerun.json",
    TrainerRerunDataSchema
  );
  validateVariantSprites(ctx, options);

  return errors;
}

if (process.argv[1]?.replace(/\\/gu, "/").endsWith("validateGameData.ts")) {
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
    console.error("\n❌ Validazione FALLITA.");
    process.exit(1);
  } else {
    console.log(
      "✨ Integrità referenziale dei dati di gioco verificata con successo.\n"
    );
    process.exit(0);
  }
}

export type { ValidateGameDataOptions, ValidationError };
export { validateGameDataRecords };
