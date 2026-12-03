import {
  type Evolution,
  type HeldItem,
  type Location,
  type Move,
  type MoveCategory,
  MoveCategorySchema,
  type MoveLearnMethod,
  MoveSchema,
  type Pokemon,
  type PokemonForm,
  type PokemonMove,
  PokemonSchema,
  type PokemonType,
  PokemonTypeSchema,
} from "@/types/pokemon";

export interface RawDumpSkill {
  id: number;
  name: string;
  skill_damage_type: string;
  base_power: number;
  base_accuracy: number;
  base_pp: number;
  priority: number;
  type: string;
  target_type: number;
  true_damage: boolean;
}

export interface RawDumpAbility {
  id: number;
  name: string;
}

export interface RawDumpForm {
  form_id: number;
  id: number;
  name: string;
  is_costume: boolean;
  is_released: boolean;
}

export interface RawDumpEvolution {
  id: number;
  name: string;
  type: string;
  val: number;
  item_name?: string;
}

export interface RawDumpMove {
  id: number;
  name: string;
  type: string;
  level?: number;
}

export interface RawDumpHeldItem {
  id: number;
  name: string;
}

export interface RawDumpLocation {
  form?: number;
  type: string;
  region_id?: number;
  region_name: string;
  location_id?: number;
  location_name?: string;
  location_name_full: string;
  min_level: number;
  max_level: number;
  season: string;
  is_horde_3x?: boolean;
  is_horde_5x?: boolean;
  rarity_flags?: number;
  rarity_morning: string;
  rarity_day: string;
  rarity_night: string;
}

export interface RawDumpMonster {
  id: number;
  name: string;
  exp_type?: number;
  exp_type_name?: string;
  catch_rate: number;
  obtainable: boolean;
  gender_ratio: number;
  height: number;
  weight: number;
  egg_groups?: string[];
  abilities?: RawDumpAbility[];
  forms?: RawDumpForm[];
  evolutions?: RawDumpEvolution[];
  moves?: RawDumpMove[];
  types?: string[];
  stats?: {
    hp: number;
    attack: number;
    defense: number;
    speed: number;
    sp_attack: number;
    sp_defense: number;
  };
  yields?: {
    exp: number;
    ev_hp: number;
    ev_attack: number;
    ev_defense: number;
    ev_speed: number;
    ev_sp_attack: number;
    ev_sp_defense: number;
  };
  tiers?: string[];
  held_items?: RawDumpHeldItem[];
  locations?: RawDumpLocation[];
}

/**
 * Maps alternate form IDs (650..667) in PokéMMO's monsters.json to their
 * canonical display names and base National Dex IDs.
 */
const ALT_FORM_METADATA: Record<number, { name: string; dexId: number }> = {
  650: { name: "Deoxys (Attack)", dexId: 386 },
  651: { name: "Deoxys (Defense)", dexId: 386 },
  652: { name: "Deoxys (Speed)", dexId: 386 },
  653: { name: "Wormadam (Sandy)", dexId: 413 },
  654: { name: "Wormadam (Trash)", dexId: 413 },
  655: { name: "Shaymin (Sky)", dexId: 492 },
  656: { name: "Giratina (Origin)", dexId: 487 },
  657: { name: "Heat Rotom", dexId: 479 },
  658: { name: "Wash Rotom", dexId: 479 },
  659: { name: "Frost Rotom", dexId: 479 },
  660: { name: "Fan Rotom", dexId: 479 },
  661: { name: "Mow Rotom", dexId: 479 },
  662: { name: "Castform (Sunny)", dexId: 351 },
  663: { name: "Castform (Rainy)", dexId: 351 },
  664: { name: "Castform (Snowy)", dexId: 351 },
  665: { name: "Basculin (Blue-Striped)", dexId: 550 },
  666: { name: "Darmanitan (Zen)", dexId: 555 },
  667: { name: "Meloetta (Pirouette)", dexId: 648 },
};

const MAX_POKEDEX_MONSTER_ID = 999;

export function normalizePokemonType(rawType: string): PokemonType {
  if (!rawType) return "";
  const formatted =
    rawType.charAt(0).toUpperCase() + rawType.slice(1).toLowerCase();
  const parsed = PokemonTypeSchema.safeParse(formatted);
  return parsed.success ? parsed.data : "";
}

export function normalizeMoveCategory(rawCategory: string): MoveCategory {
  const parsed = MoveCategorySchema.safeParse(rawCategory);
  return parsed.success ? parsed.data : "Status";
}

export function normalizeLearnMethod(rawMethod: string): MoveLearnMethod {
  if (rawMethod === "TM??" || rawMethod === "TM") return "TM";
  if (
    rawMethod === "level" ||
    rawMethod === "EGG" ||
    rawMethod === "TUTOR" ||
    rawMethod === "EVOLVE" ||
    rawMethod === "PREVO" ||
    rawMethod === "SPECIAL" ||
    rawMethod === "EGG & ITEM"
  ) {
    return rawMethod;
  }
  return "SPECIAL";
}

export function formatEggGroupName(rawGroup: string): string {
  return rawGroup
    .trim()
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

/**
 * Compacts locations that are identical across seasons into a single entry.
 */
export function compactLocations(rawLocations: RawDumpLocation[]): Location[] {
  interface GroupedLocation {
    region: string;
    location: string;
    type: string;
    minLevel: number;
    maxLevel: number;
    rarityMorning: string;
    rarityDay: string;
    rarityNight: string;
    isHorde3x: boolean;
    isHorde5x: boolean;
    seasons: string[];
  }

  const grouped = new Map<string, GroupedLocation>();

  for (const loc of rawLocations) {
    const key = [
      loc.region_name,
      loc.location_name_full,
      loc.type,
      loc.min_level,
      loc.max_level,
      loc.rarity_morning,
      loc.rarity_day,
      loc.rarity_night,
      Boolean(loc.is_horde_3x),
      Boolean(loc.is_horde_5x),
    ].join("|");

    const existing = grouped.get(key);
    if (existing) {
      if (!existing.seasons.includes(loc.season)) {
        existing.seasons.push(loc.season);
      }
    } else {
      grouped.set(key, {
        region: loc.region_name,
        location: loc.location_name_full,
        type: loc.type,
        minLevel: loc.min_level,
        maxLevel: loc.max_level,
        rarityMorning: loc.rarity_morning,
        rarityDay: loc.rarity_day,
        rarityNight: loc.rarity_night,
        isHorde3x: Boolean(loc.is_horde_3x),
        isHorde5x: Boolean(loc.is_horde_5x),
        seasons: [loc.season],
      });
    }
  }

  return Array.from(grouped.values()).map((entry) => {
    const season =
      entry.seasons.includes("Any") || entry.seasons.length >= 4
        ? "Any"
        : entry.seasons.join(", ");

    const loc: Location = {
      region: entry.region,
      location: entry.location,
      type: entry.type,
      minLevel: entry.minLevel,
      maxLevel: entry.maxLevel,
      season,
      rarityMorning: entry.rarityMorning,
      rarityDay: entry.rarityDay,
      rarityNight: entry.rarityNight,
    };

    if (entry.isHorde3x) loc.isHorde3x = true;
    if (entry.isHorde5x) loc.isHorde5x = true;

    return loc;
  });
}

/**
 * Transforms raw PokéMMO `skills.json` entries into validated `Move[]`.
 */
export function transformDumpSkills(rawSkills: RawDumpSkill[]): Move[] {
  return rawSkills
    .map((skill) =>
      MoveSchema.parse({
        id: skill.id,
        name: skill.name,
        type: normalizePokemonType(skill.type),
        category: normalizeMoveCategory(skill.skill_damage_type),
        power: skill.base_power ?? 0,
        accuracy: skill.base_accuracy ?? 0,
        pp: skill.base_pp ?? 0,
        priority: skill.priority ?? 0,
        targetType: skill.target_type ?? 0,
        trueDamage: Boolean(skill.true_damage),
      })
    )
    .sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Transforms raw PokéMMO `monsters.json` entries into validated `Pokemon[]`.
 * Excludes event bosses and debug entries (id >= 1000).
 */
export function transformDumpMonsters(
  rawMonsters: RawDumpMonster[]
): Pokemon[] {
  return rawMonsters
    .filter((m) => m.id > 0 && m.id <= MAX_POKEDEX_MONSTER_ID)
    .map((m) => {
      const altForm = ALT_FORM_METADATA[m.id];
      const name = altForm ? altForm.name : m.name;
      const dexId = altForm ? altForm.dexId : m.id;

      // Deduplicate types (single-type Pokémon appear twice in monsters.json)
      const types = Array.from(
        new Set(
          (m.types || [])
            .map(normalizePokemonType)
            .filter((t): t is PokemonType => t !== "")
        )
      );

      // Abilities: [slot1, slot2, hidden]
      const rawAbilities = m.abilities || [];
      const mainAbilities = Array.from(
        new Set(
          rawAbilities
            .slice(0, 2)
            .filter((a) => a.id > 0 && a.name && a.name !== "--")
            .map((a) => a.name)
        )
      );
      const hiddenSlot = rawAbilities[2];
      const hiddenAbility =
        hiddenSlot && hiddenSlot.id > 0 && hiddenSlot.name !== "--"
          ? hiddenSlot.name
          : null;

      const heldItems: HeldItem[] = (m.held_items || []).map((item) => ({
        id: item.id,
        name: item.name,
      }));

      const evolutions: Evolution[] = (m.evolutions || []).map((evo) => ({
        id: evo.id,
        name: evo.name,
        type: evo.type,
        val: evo.val,
        ...(evo.item_name ? { itemName: evo.item_name } : {}),
      }));

      const moves: PokemonMove[] = (m.moves || []).map((mv) => {
        const learnMethod = normalizeLearnMethod(mv.type);
        const moveObj: PokemonMove = {
          id: mv.id,
          name: mv.name,
          learnMethod,
        };
        if (typeof mv.level === "number") {
          moveObj.level = mv.level;
        }
        return moveObj;
      });

      const locations = compactLocations(m.locations || []);

      const forms: PokemonForm[] | undefined = m.forms?.map((f) => ({
        formId: f.form_id,
        id: f.id,
        name: f.name,
        isCostume: f.is_costume,
        isReleased: f.is_released,
      }));

      return PokemonSchema.parse({
        id: m.id,
        dexId,
        name,
        types,
        obtainable: Boolean(m.obtainable),
        expType: m.exp_type_name || "",
        catchRate: m.catch_rate ?? 0,
        genderRatio: m.gender_ratio ?? 255,
        height: m.height ?? 0,
        weight: m.weight ?? 0,
        eggGroups: (m.egg_groups || []).map(formatEggGroupName),
        abilities: {
          main: mainAbilities,
          hidden: hiddenAbility,
        },
        baseStats: {
          hp: m.stats?.hp ?? 0,
          atk: m.stats?.attack ?? 0,
          def: m.stats?.defense ?? 0,
          spa: m.stats?.sp_attack ?? 0,
          spd: m.stats?.sp_defense ?? 0,
          spe: m.stats?.speed ?? 0,
        },
        yields: {
          exp: m.yields?.exp ?? 0,
          evHp: m.yields?.ev_hp ?? 0,
          evAtk: m.yields?.ev_attack ?? 0,
          evDef: m.yields?.ev_defense ?? 0,
          evSpa: m.yields?.ev_sp_attack ?? 0,
          evSpd: m.yields?.ev_sp_defense ?? 0,
          evSpe: m.yields?.ev_speed ?? 0,
        },
        tiers: m.tiers || [],
        heldItems,
        evolutions,
        moves,
        locations,
        ...(forms ? { forms } : {}),
      });
    })
    .sort((a, b) => a.id - b.id);
}
