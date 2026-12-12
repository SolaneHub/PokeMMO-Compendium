import { act, render, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as pokedexService from "@/services/pokedexService";
import type { Pokemon } from "@/types/pokemon";

import { PokedexProvider, usePokedexContext } from "./PokedexContext";

const mockPokemonList: Pokemon[] = [
  {
    id: 131,
    dexId: 131,
    name: "Lapras",
    types: ["Water", "Ice"],
    obtainable: true,
    expType: "Slow",
    catchRate: 45,
    genderRatio: 127,
    height: 2.5,
    weight: 220,
    eggGroups: ["Monster", "Water 1"],
    abilities: { main: ["Water Absorb", "Shell Armor"], hidden: "Hydration" },
    baseStats: { hp: 130, atk: 85, def: 80, spa: 85, spd: 95, spe: 60 },
    yields: {
      exp: 187,
      evHp: 2,
      evAtk: 0,
      evDef: 0,
      evSpa: 0,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["NU"],
    heldItems: [],
    evolutions: [],
    moves: [],
    locations: [],
  },
];

const wrapper = ({ children }: { children: ReactNode }) => {
  return <PokedexProvider>{children}</PokedexProvider>;
};

describe("PokedexContext", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearQueryCache();
  });

  it("throws error if used outside provider", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
    expect(() => renderHook(() => usePokedexContext())).toThrow();
    consoleSpy.mockRestore();
  });

  describe("with PokedexProvider", () => {
    it("does not fetch pokedex summary when mounted without consumers", () => {
      const spy = vi.spyOn(pokedexService, "getPokedexSummary");
      render(
        <PokedexProvider>
          <div>No consumer</div>
        </PokedexProvider>
      );

      expect(spy).not.toHaveBeenCalled();
    });

    it("fetches data on mount and updates state correctly", async () => {
      vi.spyOn(pokedexService, "getPokedexSummary").mockResolvedValueOnce(
        mockPokemonList
      );

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      expect(result.current.allPokemonData.length).toBe(mockPokemonList.length);
      expect(result.current.pokemonMap.get("Lapras")).toBeDefined();
      expect(result.current.pokemonNames).toContain("Lapras");
    });

    it("handles error during initial fetch", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
      vi.spyOn(pokedexService, "getPokedexSummary").mockRejectedValueOnce(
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
      vi.spyOn(pokedexService, "getPokedexSummary").mockResolvedValueOnce(
        mockPokemonList
      );
      const byIdSpy = vi
        .spyOn(pokedexService, "getPokemonById")
        .mockResolvedValueOnce(mockPokemonList[0] ?? null);

      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      let details: unknown;
      await act(async () => {
        details = await result.current.getPokemonDetails("131");
      });

      expect(details).toBeDefined();
      expect(byIdSpy).toHaveBeenCalledTimes(1);

      await act(async () => {
        await result.current.getPokemonDetails("131");
      });
      expect(byIdSpy).toHaveBeenCalledTimes(1);
    });
  });
});
