import { render, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as movesService from "@/services/movesService";

import { MovesProvider, useMoves } from "./MovesContext";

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
});
