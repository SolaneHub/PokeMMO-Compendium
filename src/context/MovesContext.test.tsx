import { render, renderHook, screen, waitFor } from "@testing-library/react";
import {
  resetMockDatabase,
  setupMockDatabase,
  wireMockDatabaseToFirestore,
} from "@tests/harness/offlineMockHarness";
import * as firestoreLite from "firebase/firestore/lite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";

import { MovesProvider, useMoves } from "./MovesContext";

describe("MovesContext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    clearQueryCache();
    resetMockDatabase();
    setupMockDatabase();
    wireMockDatabaseToFirestore();
  });

  it("returns fallback and warns if useMoves is used outside of MovesProvider", () => {
    const consoleWarn = vi.spyOn(console, "warn").mockImplementation(() => {
      // Mock console.warn
    });
    const { result } = renderHook(() => useMoves());
    expect(consoleWarn).toHaveBeenCalledWith(
      "useMoves was called outside of a MovesProvider. Returning empty fallback state."
    );
    expect(result.current.moves).toEqual([]);
    expect(result.current.isLoading).toBe(false);
    consoleWarn.mockRestore();
  });

  it("does not fetch moves when mounted without consumers", () => {
    render(
      <MovesProvider>
        <div>No consumer</div>
      </MovesProvider>
    );

    expect(firestoreLite.getDoc).not.toHaveBeenCalled();
    expect(firestoreLite.getDocs).not.toHaveBeenCalled();
  });

  it("fetches moves on mount", async () => {
    const TestComponent = () => {
      const { moves, isLoading } = useMoves();
      if (isLoading) return <div>Loading...</div>;
      return (
        <ul>
          {moves.map((m) => (
            <li key={m.id}>{m.name}</li>
          ))}
        </ul>
      );
    };

    render(
      <MovesProvider>
        <TestComponent />
      </MovesProvider>
    );

    expect(screen.getByText("Loading...")).toBeInTheDocument();

    await waitFor(() => {
      expect(screen.queryByText("Loading...")).not.toBeInTheDocument();
    });

    expect(screen.getByText("Hydro Pump")).toBeInTheDocument();
    expect(screen.getByText("Flamethrower")).toBeInTheDocument();
    expect(firestoreLite.getDoc).toHaveBeenCalledTimes(1);
  });

  it("handles fetch error gracefully", async () => {
    vi.mocked(firestoreLite.getDoc).mockRejectedValueOnce(
      new Error("Fetch failed")
    );
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {
      // Mock console.error
    });

    const Consumer = () => {
      useMoves();
      return <div />;
    };

    render(
      <MovesProvider>
        <Consumer />
      </MovesProvider>
    );

    await waitFor(() => {
      expect(consoleSpy).toHaveBeenCalledWith(
        "Error fetching moves:",
        expect.any(Error)
      );
    });

    consoleSpy.mockRestore();
  });
});
