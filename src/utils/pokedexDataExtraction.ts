import type { Pokemon } from "../types/pokemon";

interface PokedexSummary {
  pokemonNames: string[];
  abilityNames: string[];
  itemNames: string[];
}

function collectPokemonMetadata(
  pokemon: Pokemon,
  pokemonNames: Set<string>,
  abilityNames: Set<string>,
  itemNames: Set<string>
): void {
  if (pokemon.name) {
    pokemonNames.add(pokemon.name);
  }
  for (const ability of pokemon.abilities?.main ?? []) {
    abilityNames.add(ability);
  }
  if (pokemon.abilities?.hidden) {
    abilityNames.add(pokemon.abilities.hidden);
  }
  for (const item of pokemon.heldItems ?? []) {
    if (item.name) {
      itemNames.add(item.name);
    }
  }
}

export const extractPokedexData = (
  pokedexData: Pokemon[] | null
): PokedexSummary => {
  if (!pokedexData) {
    return {
      pokemonNames: [],
      abilityNames: [],
      itemNames: [],
    };
  }

  const pokemonNames = new Set<string>();
  const abilityNames = new Set<string>();
  const itemNames = new Set<string>();

  for (const pokemon of pokedexData) {
    collectPokemonMetadata(pokemon, pokemonNames, abilityNames, itemNames);
  }

  // Keep some common items even if not in pokedex yet
  const commonItems = [
    "Assault Vest",
    "Cheri Berry",
    "Choice Band",
    "Choice Scarf",
    "Choice Specs",
    "Focus Sash",
    "Ground Gem",
    "Heat Rock",
    "Life Orb",
    "Light Clay",
    "Mystic Water",
    "Rocky Helmet",
    "Water Gem",
  ];
  for (const item of commonItems) {
    itemNames.add(item);
  }

  return {
    pokemonNames: Array.from(pokemonNames).sort((a, b) => a.localeCompare(b)),
    abilityNames: Array.from(abilityNames).sort((a, b) => a.localeCompare(b)),
    itemNames: Array.from(itemNames).sort((a, b) => a.localeCompare(b)),
  };
};

export const getPokemonIdByName = (
  name: string,
  pokedexData: Pokemon[] | null
): number | null => {
  if (!pokedexData) {
    return null;
  }
  const pokemon = pokedexData.find((p) => p.name === name);
  return pokemon ? pokemon.id : null;
};
