import { render, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as pokedexService from "@/services/pokedexService";

import { PokedexProvider, usePokedexContext } from "./PokedexContext";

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

  it("does not fetch pokedex summary when mounted without consumers", () => {
    const spy = vi.spyOn(pokedexService, "getPokedexSummary");
    render(
      <PokedexProvider>
        <div>No consumer</div>
      </PokedexProvider>
    );

    expect(spy).not.toHaveBeenCalled();
  });
});
