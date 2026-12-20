import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { fetchDataQuery } from "@/hooks/useDataQuery";
import { usePokedexSummaryQuery } from "@/hooks/usePokedexData";
import { getPokemonById } from "@/services/pokedexService";
import type { Pokemon } from "@/types/pokemon";

interface PokedexContextType {
  pokemonNames: string[];
  abilityNames: string[];
  itemNames: string[];
  allPokemonData: Pokemon[];
  pokemonMap: Map<string, Pokemon>;
  pokemonColorMap: Record<string, string>;
  isLoading: boolean;
  error: Error | null;
  refetch: () => Promise<void>;
  getPokemonDetails: (id: string | number) => Promise<Pokemon | null>;
}

const PokedexContext = createContext<PokedexContextType | undefined>(undefined);

const PokedexEnableContext = createContext<(() => void) | undefined>(undefined);

interface PokedexProviderProps {
  children: ReactNode;
}

const emptyData = {
  pokemonNames: [],
  abilityNames: [],
  itemNames: [],
  allPokemonData: [],
  pokemonMap: new Map<string, Pokemon>(),
  pokemonColorMap: {},
};

const PokedexProvider = ({ children }: PokedexProviderProps) => {
  const [isEnabled, setIsEnabled] = useState(false);
  const enable = useCallback(() => {
    setIsEnabled(true);
  }, []);

  const { data, isLoading, error, refetch } = usePokedexSummaryQuery({
    enabled: isEnabled,
  });

  const getPokemonDetails = useCallback((id: string | number) => {
    const idStr = id.toString();

    return fetchDataQuery(
      `pokemon:${idStr}`,
      async () => {
        const fullData = await getPokemonById(idStr);
        if (fullData) {
          return { ...fullData, _isFullData: true };
        }
        return null;
      },
      { ttl: Number.POSITIVE_INFINITY }
    );
  }, []);

  const value = useMemo(
    () => ({
      ...(data || emptyData),
      isLoading: !isEnabled || isLoading,
      error,
      refetch: async () => {
        await refetch();
      },
      getPokemonDetails,
    }),
    [data, isEnabled, isLoading, error, refetch, getPokemonDetails]
  );

  return (
    <PokedexEnableContext.Provider value={enable}>
      <PokedexContext.Provider value={value}>
        {children}
      </PokedexContext.Provider>
    </PokedexEnableContext.Provider>
  );
};

const usePokedexContext = () => {
  const context = useContext(PokedexContext);
  const enable = useContext(PokedexEnableContext);

  useEffect(() => {
    enable?.();
  }, [enable]);

  if (!context) {
    throw new Error("usePokedexContext must be used within a PokedexProvider");
  }
  return context;
};

export type { PokedexContextType };
export { PokedexContext, PokedexProvider, usePokedexContext };
