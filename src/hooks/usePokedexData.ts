import { useDataQuery } from "@/hooks/useDataQuery";
import { getPokedexSummary } from "@/services/pokedexService";
import type { Pokemon } from "@/types/pokemon";
import { extractPokedexData } from "@/utils/pokedexDataExtraction";
import { initializePokemonColorMap } from "@/utils/pokemonMoveTokenizer";

export const usePokedexSummaryQuery = (options?: { enabled?: boolean }) => {
  return useDataQuery(
    "pokedex:summary",
    async () => {
      const rawData = await getPokedexSummary();

      rawData.sort((a, b) => a.id - b.id);

      const initializedPokemonColorMap = initializePokemonColorMap(rawData);
      const processed = extractPokedexData(rawData);

      const pokemonMap = new Map<string, Pokemon>();
      for (const p of rawData) {
        pokemonMap.set(p.name, p);
        pokemonMap.set(p.id.toString(), p);
      }

      return {
        ...processed,
        allPokemonData: rawData,
        pokemonMap,
        pokemonColorMap: initializedPokemonColorMap,
      };
    },
    {
      enabled: options?.enabled ?? true,
      ttl: 1000 * 60 * 60 * 24, // 24 ore per dati statici di gioco
    }
  );
};
