import { renderHook } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it, vi } from "vitest";
import { getPokedexSummary } from "@/firebase/services/pokedexService";
import * as dataQueryModule from "@/hooks/useDataQuery";
import type { Pokemon } from "@/types/pokemon";

import { usePokedexSummaryQuery } from "./usePokedexData";

vi.mock("@/hooks/useDataQuery", () => ({
  useDataQuery: vi.fn(),
}));

vi.mock("@/firebase/services/pokedexService", () => ({
  getPokedexSummary: vi.fn(),
}));

describe("usePokedexData hooks", () => {
  const mockPokemonList = [
    createMockPokemon({ id: 2, dexId: 2, name: "Ivysaur", catchRate: 45 }),
    createMockPokemon({ id: 1, dexId: 1, name: "Bulbasaur", catchRate: 45 }),
  ];

  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("usePokedexSummaryQuery", () => {
    it("calls useDataQuery with correct options and sorting", async () => {
      vi.mocked(dataQueryModule.useDataQuery).mockReturnValue({
        data: undefined,
        isLoading: true,
        error: null,
        refetch: vi.fn(),
      });

      renderHook(() => usePokedexSummaryQuery());

      expect(dataQueryModule.useDataQuery).toHaveBeenCalledWith(
        "pokedex:summary",
        expect.any(Function),
        {
          enabled: true,
          ttl: 1000 * 60 * 60 * 24,
        }
      );

      // Test the query function logic
      const call = vi.mocked(dataQueryModule.useDataQuery).mock.calls[0];
      if (!call) throw new Error("useDataQuery not called");
      const queryFn = call[1] as () => Promise<{
        allPokemonData: Pokemon[];
        pokemonMap: Map<string, Pokemon>;
      }>;
      vi.mocked(getPokedexSummary).mockResolvedValueOnce(mockPokemonList);

      const result = await queryFn();

      const firstPokemon = result.allPokemonData[0];
      const secondPokemon = result.allPokemonData[1];
      expect(firstPokemon?.name).toBe("Bulbasaur"); // Sorted by ID
      expect(secondPokemon?.name).toBe("Ivysaur");
      expect(result.pokemonMap.get("Bulbasaur")).toBeDefined();
    });

    it("passes enabled: false to useDataQuery when disabled", () => {
      vi.mocked(dataQueryModule.useDataQuery).mockReturnValue({
        data: undefined,
        isLoading: false,
        error: null,
        refetch: vi.fn(),
      });

      renderHook(() => usePokedexSummaryQuery({ enabled: false }));

      expect(dataQueryModule.useDataQuery).toHaveBeenCalledWith(
        "pokedex:summary",
        expect.any(Function),
        {
          enabled: false,
          ttl: 1000 * 60 * 60 * 24,
        }
      );
    });
  });
});
