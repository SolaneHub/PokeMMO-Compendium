import { getPokedexSummary } from "@/firebase/services/pokedexService";
import { useDataQuery } from "@/hooks/useDataQuery";
import type { Pokemon } from "@/types/pokemon";
import { extractPokedexData } from "@/utils/pokedexDataExtraction";
import { initializePokemonColorMap } from "@/utils/pokemonMoveColors";

export const usePokedexSummaryQuery = (options?: { enabled?: boolean }) => {
  return useDataQuery(
    "pokedex:summary",
    async () => {
      const rawData = await getPokedexSummary();

      rawData.sort((a, b) => a.id - b.id);

      const initializedPokemonColorMap = initializePokemonColorMap(rawData);
      const processed = extractPokedexData(rawData);

      const pokemonMap = new Map<string, Pokemon>();
      rawData.forEach((p) => {
        pokemonMap.set(p.name, p);
        pokemonMap.set(p.id.toString(), p);
      });

      return {
        ...processed,
        allPokemonData: rawData,
        fullList: rawData,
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
