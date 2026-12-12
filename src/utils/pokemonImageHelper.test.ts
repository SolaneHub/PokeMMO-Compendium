import { afterEach, describe, expect, it, vi } from "vitest";

import {
  formatItemNameForUrl,
  getSpriteUrlById,
  getSpriteUrlByName,
} from "./pokemonImageHelper";

describe("pokemonImageHelper", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  describe("getSpriteUrlByName", () => {
    it("should return local SVG path for standard pokemon with default BASE_URL", () => {
      const url = getSpriteUrlByName("Bulbasaur");
      expect(url).toBe("/sprites/pokemon/1.svg");
    });

    it("should respect custom import.meta.env.BASE_URL (e.g. GitHub Pages subpath)", () => {
      vi.stubEnv("BASE_URL", "/PokeMMO-Compendium/");
      expect(getSpriteUrlByName("Bulbasaur")).toBe(
        "/PokeMMO-Compendium/sprites/pokemon/1.svg"
      );
      expect(getSpriteUrlByName("Deoxys (Attack)")).toBe(
        "/PokeMMO-Compendium/sprites/pokemon/10001.svg"
      );
      expect(getSpriteUrlById(25)).toBe(
        "/PokeMMO-Compendium/sprites/pokemon/25.svg"
      );
    });

    it("should normalize BASE_URL without trailing slash", () => {
      vi.stubEnv("BASE_URL", "/PokeMMO-Compendium");
      expect(getSpriteUrlByName("Pikachu")).toBe(
        "/PokeMMO-Compendium/sprites/pokemon/25.svg"
      );
    });

    it("should handle variants with IDs", () => {
      const url = getSpriteUrlByName("Deoxys (Attack)");
      expect(url).toBe("/sprites/pokemon/10001.svg");
    });

    it("should handle Nidoran special cases", () => {
      expect(getSpriteUrlByName("Nidoran♀")).toBe("/sprites/pokemon/29.svg");
      expect(getSpriteUrlByName("Nidoran♂")).toBe("/sprites/pokemon/32.svg");
    });

    it("should handle Basculin (Red-Striped)", () => {
      expect(getSpriteUrlByName("Basculin (Red-Striped)")).toBe(
        "/sprites/pokemon/550.svg"
      );
    });

    it("should return null for unknown pokemon", () => {
      expect(getSpriteUrlByName("Unknown")).toBeNull();
    });
  });

  describe("formatItemNameForUrl", () => {
    it("should format standard item names", () => {
      expect(formatItemNameForUrl("Quick Claw")).toBe("Quick_Claw");
    });

    it("should handle Poké Ball special cases", () => {
      expect(formatItemNameForUrl("Poké Ball")).toBe("Poké_Ball");
      expect(formatItemNameForUrl("Poke Ball")).toBe("Poké_Ball");
    });

    it("should remove parentheses and trim", () => {
      expect(formatItemNameForUrl("Leftovers (5%)")).toBe("Leftovers");
    });

    it("should return empty string for empty input", () => {
      expect(formatItemNameForUrl("")).toBe("");
    });
  });
});
