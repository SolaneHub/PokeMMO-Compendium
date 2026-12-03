import { act, render, renderHook, waitFor } from "@testing-library/react";
import {
  mockPokemonList,
  resetMockDatabase,
  setupMockDatabase,
  wireMockDatabaseToFirestore,
} from "@tests/harness/offlineMockHarness";
import * as firestoreLite from "firebase/firestore/lite";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";

import { PokedexProvider, usePokedexContext } from "./PokedexContext";

const wrapper = ({ children }: { children: ReactNode }) => {
  return <PokedexProvider>{children}</PokedexProvider>;
};

describe("PokedexContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearQueryCache();
    resetMockDatabase();
    setupMockDatabase();
    wireMockDatabaseToFirestore();
  });

  it("throws error if used outside provider", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
    expect(() => renderHook(() => usePokedexContext())).toThrow();
    consoleSpy.mockRestore();
  });

  describe("with PokedexProvider", () => {
    it("does not fetch pokedex summary when mounted without consumers", () => {
      render(
        <PokedexProvider>
          <div>No consumer</div>
        </PokedexProvider>
      );

      expect(firestoreLite.getDoc).not.toHaveBeenCalled();
      expect(firestoreLite.getDocs).not.toHaveBeenCalled();
    });

    it("fetches data on mount and updates state correctly", async () => {
      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(
        () => {
          expect(result.current.isLoading).toBe(false);
        },
        { timeout: 2000 }
      );

      expect(result.current.allPokemonData.length).toBe(mockPokemonList.length);
      expect(result.current.pokemonMap.get("Lapras")).toBeDefined();
      expect(result.current.pokemonNames).toContain("Lapras");
    });

    it("handles error during initial fetch", async () => {
      const consoleSpy = vi.spyOn(console, "error").mockImplementation(vi.fn());
      vi.mocked(firestoreLite.getDoc).mockRejectedValueOnce(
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
      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const getDocCallsAfterInit = vi.mocked(firestoreLite.getDoc).mock.calls
        .length;

      let details: unknown;
      await act(async () => {
        details = await result.current.getPokemonDetails("131");
      });

      expect(details).toEqual(
        expect.objectContaining({
          id: 131,
          name: "Lapras",
          _isFullData: true,
        })
      );
      expect(vi.mocked(firestoreLite.getDoc).mock.calls.length).toBe(
        getDocCallsAfterInit + 1
      );

      await act(async () => {
        details = await result.current.getPokemonDetails("131");
      });

      expect(vi.mocked(firestoreLite.getDoc).mock.calls.length).toBe(
        getDocCallsAfterInit + 1
      );
    });

    it("refetch re-triggers data fetching", async () => {
      const { result } = renderHook(() => usePokedexContext(), { wrapper });

      await waitFor(() => {
        expect(result.current.isLoading).toBe(false);
      });

      const initialCalls = vi.mocked(firestoreLite.getDoc).mock.calls.length;

      await act(async () => {
        await result.current.refetch();
      });

      expect(vi.mocked(firestoreLite.getDoc).mock.calls.length).toBeGreaterThan(
        initialCalls
      );
    });
  });
});
