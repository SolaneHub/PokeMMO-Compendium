import { render, renderHook, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as movesService from "@/services/movesService";

import { MovesProvider, useMoves } from "./MovesContext";

const mockMoves = [
  {
    id: 1,
    name: "Hydro Pump",
    type: "Water",
    category: "Special",
    power: 110,
    accuracy: 80,
    pp: 5,
    description: "Blasts water.",
  },
  {
    id: 2,
    name: "Flamethrower",
    type: "Fire",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
    description: "Scorches foe.",
  },
];

describe("MovesContext", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    clearQueryCache();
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
    const spy = vi.spyOn(movesService, "getMoves");
    render(
      <MovesProvider>
        <div>No consumer</div>
      </MovesProvider>
    );

    expect(spy).not.toHaveBeenCalled();
  });

  it("fetches moves on mount", async () => {
    const spy = vi
      .spyOn(movesService, "getMoves")
      .mockResolvedValueOnce(mockMoves as never);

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
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it("handles fetch error gracefully", async () => {
    vi.spyOn(movesService, "getMoves").mockRejectedValueOnce(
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
      expect(consoleSpy).toHaveBeenCalled();
    });
    consoleSpy.mockRestore();
  });
});
