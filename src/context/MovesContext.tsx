import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import { getMoves } from "@/firebase/services/movesService";
import { useDataQuery } from "@/hooks/useDataQuery";
import type { Move } from "@/types/pokemon";

export interface MovesContextType {
  moves: Move[];
  movesById: Map<number, Move>;
  movesByName: Map<string, Move>;
  isLoading: boolean;
  refetch: () => Promise<void>;
}

const MovesContext = createContext<MovesContextType | undefined>(undefined);
const MovesEnableContext = createContext<(() => void) | undefined>(undefined);

const EMPTY_MOVES_BY_ID = new Map<number, Move>();
const EMPTY_MOVES_BY_NAME = new Map<string, Move>();

export const MovesProvider = ({ children }: { children: ReactNode }) => {
  const [isEnabled, setIsEnabled] = useState(false);
  const enable = useCallback(() => {
    setIsEnabled(true);
  }, []);

  const fetcher = useCallback(async () => {
    try {
      return await getMoves();
    } catch (error) {
      console.error("Error fetching moves:", error);
      throw error;
    }
  }, []);

  const {
    data: moves = [],
    isLoading,
    refetch,
  } = useDataQuery<Move[]>("moves:master", fetcher, {
    enabled: isEnabled,
    ttl: 1000 * 60 * 60 * 24,
  });

  const { movesById, movesByName } = useMemo(() => {
    const byId = new Map<number, Move>();
    const byName = new Map<string, Move>();
    for (const move of moves) {
      byId.set(move.id, move);
      byName.set(move.name.toLowerCase(), move);
    }
    return { movesById: byId, movesByName: byName };
  }, [moves]);

  const value = useMemo(
    () => ({
      moves,
      movesById,
      movesByName,
      isLoading,
      refetch: async () => {
        await refetch();
      },
    }),
    [moves, movesById, movesByName, isLoading, refetch]
  );

  return (
    <MovesEnableContext.Provider value={enable}>
      <MovesContext.Provider value={value}>{children}</MovesContext.Provider>
    </MovesEnableContext.Provider>
  );
};

export const useMoves = () => {
  const context = useContext(MovesContext);
  const enable = useContext(MovesEnableContext);

  useEffect(() => {
    enable?.();
  }, [enable]);

  if (!context) {
    console.warn(
      "useMoves was called outside of a MovesProvider. Returning empty fallback state."
    );
    return {
      moves: [],
      movesById: EMPTY_MOVES_BY_ID,
      movesByName: EMPTY_MOVES_BY_NAME,
      isLoading: false,
      refetch: () => Promise.resolve(),
    };
  }
  return context;
};
