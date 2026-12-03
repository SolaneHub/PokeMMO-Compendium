import { act, render, renderHook, waitFor } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as pokedexService from "@/firebase/services/pokedexService";
import { clearQueryCache } from "@/hooks/useDataQuery";
import type { Pokemon } from "@/types/pokemon";

import { PokedexProvider, usePokedexContext } from "./PokedexContext";

// Mock the services
vi.mock("@/firebase/services/pokedexService", () => ({
  getPokedexSummary: vi.fn(),
  getPokemonById: vi.fn(),
}));

const wrapper = ({ children }: { children: ReactNode }) => {
  return <PokedexProvider>{children}</PokedexProvider>;
};

describe("PokedexContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearQueryCache();
  });

  it("throws error if used outside provider", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
    expect(() => renderHook(() => usePokedexContext())).toThrow();
    consoleSpy.mockRestore();
  });

  describe("with PokedexProvider", () => {
    const mockSummary: Pokemon[] = [
      createMockPokemon({
        id: 1,
        dexId: 1,
        name: "Bulbasaur",
        types: ["Grass"],
      }),
      createMockPokemon({ id: 2, dexId: 2, name: "Ivysaur", types: ["Grass"] }),
    ];

    it("does not fetch pokedex summary when mounted without consumers", () => {
      render(
        <PokedexProvider>
          <div>No consumer</div>
        </PokedexProvider>
      );

      expect(pokedexService.getPokedexSummary).not.toHaveBeenCalled();
    });

    it("fetches data on mount and updates state correctly", async () => {
      vi.mocked(pokedexService.getPokedexSummary).mockResolvedValue(
        mockSummary
      );

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      // Wait for the data to load
      await waitFor(
        () => {
          expect(result.current.isLoading).toBe(false);
        },
        { timeout: 2000 }
      );

      // Check if data is populated correctly
      expect(result.current.allPokemonData.length).toBe(2);
      expect(result.current.pokemonMap.get("Bulbasaur")).toBeDefined();
      expect(result.current.pokemonNames).toContain("Bulbasaur");
    });

    it("handles error during initial fetch", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
      vi.mocked(pokedexService.getPokedexSummary).mockRejectedValue(
        new Error("Network error")
      );

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.allPokemonData.length).toBe(0);
      expect(result.current.pokemonMap.size).toBe(0);
      consoleSpy.mockRestore();
    });

    it("getPokemonDetails fetches and caches detailed data", async () => {
      vi.mocked(pokedexService.getPokedexSummary).mockResolvedValue([
        createMockPokemon({
          id: 1,
          dexId: 1,
          name: "Bulbasaur",
          types: ["Grass"],
        }),
      ]);

      const fullDetails = createMockPokemon({
        id: 1,
        dexId: 1,
        name: "Bulbasaur",
        types: ["Grass", "Poison"],
        _isFullData: true,
      });
      vi.mocked(pokedexService.getPokemonById).mockResolvedValue(fullDetails);

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      // Call getPokemonDetails
      let details: unknown;
      await act(async () => {
        details = await result.current.getPokemonDetails("1");
      });

      expect(details).toEqual(fullDetails);
      expect(pokedexService.getPokemonById).toHaveBeenCalledWith("1");

      // Second call should return from cache
      await act(async () => {
        details = await result.current.getPokemonDetails("1");
      });

      // getPokemonById should only have been called ONCE due to caching
      // Note: React Query's fetchQuery will call it again if it considers it stale,
      // but with staleTime: Infinity it should be cached.
      expect(pokedexService.getPokemonById).toHaveBeenCalledTimes(1);
    });

    it("refetch re-triggers data fetching", async () => {
      vi.mocked(pokedexService.getPokedexSummary).mockResolvedValue(
        mockSummary
      );

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(pokedexService.getPokedexSummary).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current.refetch();
      });

      expect(pokedexService.getPokedexSummary).toHaveBeenCalledTimes(2);
    });
  });
});
