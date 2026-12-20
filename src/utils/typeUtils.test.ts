import { describe, expect, it } from "vitest";

import { calculateDefenses } from "./typeUtils";

describe("typeUtils", () => {
  it("calculates dual-type 4x weaknesses and 0.25x resistances", () => {
    const defenses = calculateDefenses(["Fire", "Flying"]);
    expect(defenses["Rock"]).toBe(4);
    expect(defenses["Grass"]).toBe(0.25);
    expect(defenses["Bug"]).toBe(0.25);
    expect(defenses["Water"]).toBe(2);
  });

  it("preserves immunity over resistances in dual types", () => {
    const defenses = calculateDefenses(["Ghost", "Poison"]);
    expect(defenses["Normal"]).toBe(0);
    expect(defenses["Fighting"]).toBe(0);
    expect(defenses["Ghost"]).toBe(2);
  });
});
