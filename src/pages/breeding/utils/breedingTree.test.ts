import { describe, expect, it } from "vitest";

import {
  calculateRowConfigs,
  generateBreedingTree,
  getStatColors,
  toggleTreeNode,
} from "./breedingTree";

describe("breedingTree edge cases", () => {
  describe("getStatColors", () => {
    it("maps known stats to colors and unknown to #ffffff", () => {
      const colors = getStatColors(["HP", "UnknownStat"]);
      expect(colors[0]).toBeDefined();
      expect(colors[0]).not.toBe("#ffffff");
      expect(colors[1]).toBe("#ffffff");
    });
  });

  describe("generateBreedingTree", () => {
    it("returns empty array when stats are empty", () => {
      expect(generateBreedingTree(0, [], false)).toEqual([]);
    });

    it("clamps IV count to maximum 6", () => {
      const stats = ["HP", "Atk", "Def", "SpA", "SpD", "Spe", "Extra"];
      const tree = generateBreedingTree(7, stats, false);
      expect(tree.length).toBe(6);
    });
  });

  describe("toggleTreeNode", () => {
    it("activates ancestors when a child node is turned on", () => {
      const activeIds = new Set<string>();
      const updated = toggleTreeNode(activeIds, 1, 0, 2);
      expect(updated.has("1-0")).toBe(true);
      expect(updated.has("0-0")).toBe(true);
      expect(updated.has("0-1")).toBe(true);
    });

    it("deactivates descendants when an ancestor node is turned off", () => {
      const activeIds = new Set<string>(["0-0", "0-1", "1-0"]);
      const updated = toggleTreeNode(activeIds, 0, 0, 2);
      expect(updated.has("0-0")).toBe(false);
      expect(updated.has("1-0")).toBe(false);
    });
  });

  describe("calculateRowConfigs", () => {
    it("returns empty array for 0 rows", () => {
      expect(calculateRowConfigs(0)).toEqual([]);
    });

    it("computes positive gaps for each requested row", () => {
      const configs = calculateRowConfigs(3);
      expect(configs).toHaveLength(3);
      for (const config of configs) {
        expect(config.pairGap).toBeGreaterThan(0);
        expect(config.rowGap).toBeGreaterThan(0);
      }
    });
  });
});
