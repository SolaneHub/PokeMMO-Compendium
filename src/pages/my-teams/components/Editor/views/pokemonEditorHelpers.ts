import type { Pokemon } from "@/types/pokemon";
import type { TeamMember } from "@/types/teams";
import { getPokemonIdByName } from "@/utils/pokedexDataExtraction";

export const NATURES = [
  "Adamant",
  "Bashful",
  "Bold",
  "Brave",
  "Calm",
  "Careful",
  "Docile",
  "Gentle",
  "Hardy",
  "Hasty",
  "Impish",
  "Jolly",
  "Lax",
  "Lonely",
  "Mild",
  "Modest",
  "Naive",
  "Naughty",
  "Quiet",
  "Quirky",
  "Rash",
  "Relaxed",
  "Sassy",
  "Serious",
  "Timid",
];

export interface PokemonFormData extends Omit<TeamMember, "moves"> {
  moves: string[];
}

export const getInitialFormData = (
  inputData: TeamMember | null
): PokemonFormData => {
  if (inputData) {
    return {
      name: inputData.name || "",
      item: inputData.item || "",
      ability: inputData.ability || "",
      nature: inputData.nature || "",
      evs: inputData.evs || "",
      ivs: inputData.ivs || "",
      moves: [
        inputData.moves?.[0] || "",
        inputData.moves?.[1] || "",
        inputData.moves?.[2] || "",
        inputData.moves?.[3] || "",
      ],
      dexId: inputData.dexId || null,
    };
  }
  return {
    name: "",
    item: "",
    ability: "",
    nature: "",
    evs: "",
    ivs: "",
    moves: ["", "", "", ""],
    dexId: null,
  };
};

export const buildSavedTeamMember = (
  formData: PokemonFormData,
  allPokemonData: Pokemon[]
): TeamMember => {
  const cleanMoves = formData.moves.filter((m) => m.trim() !== "");
  const pokemonDexId = getPokemonIdByName(formData.name, allPokemonData);
  return { ...formData, moves: cleanMoves, dexId: pokemonDexId };
};
