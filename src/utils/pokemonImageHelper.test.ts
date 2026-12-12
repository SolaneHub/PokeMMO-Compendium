import { afterEach, describe, expect, it, vi } from "vitest";

import {
  formatItemNameForUrl,
  getItemSpriteUrl,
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

  describe("getItemSpriteUrl", () => {
    it("should return local PNG path with default BASE_URL", () => {
      expect(getItemSpriteUrl("Choice Specs")).toBe(
        "/sprites/items/Choice_Specs.png"
      );
      expect(getItemSpriteUrl("Leftovers (5%)")).toBe(
        "/sprites/items/Leftovers.png"
      );
      expect(getItemSpriteUrl("Poké Ball")).toBe(
        "/sprites/items/Poké_Ball.png"
      );
    });

    it("should respect custom import.meta.env.BASE_URL", () => {
      vi.stubEnv("BASE_URL", "/PokeMMO-Compendium/");
      expect(getItemSpriteUrl("Quick Claw")).toBe(
        "/PokeMMO-Compendium/sprites/items/Quick_Claw.png"
      );
    });

    it("should normalize BASE_URL without trailing slash", () => {
      vi.stubEnv("BASE_URL", "/PokeMMO-Compendium");
      expect(getItemSpriteUrl("Leftovers")).toBe(
        "/PokeMMO-Compendium/sprites/items/Leftovers.png"
      );
    });

    it("should return null for empty or placeholder item names", () => {
      expect(getItemSpriteUrl("")).toBeNull();
      expect(getItemSpriteUrl("   ")).toBeNull();
      expect(getItemSpriteUrl("?")).toBeNull();
    });
  });
});
