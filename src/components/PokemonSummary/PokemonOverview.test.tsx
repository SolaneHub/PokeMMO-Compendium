import { render, screen } from "@testing-library/react";
import { createMockPokemon } from "@tests/harness/factories";
import { describe, expect, it } from "vitest";

import PokemonOverview from "./PokemonOverview";

const mockPokemon = createMockPokemon({
  id: 143,
  dexId: 143,
  name: "Snorlax",
  types: ["Normal"],
  baseStats: { hp: 160, atk: 110, def: 65, spa: 65, spd: 110, spe: 30 },
  abilities: { main: ["Immunity", "Thick Fat"], hidden: "Gluttony" },
  height: 21,
  weight: 4600,
  catchRate: 25,
  genderRatio: 31,
  expType: "Slow",
  eggGroups: ["Monster"],
  heldItems: [{ id: 5234, name: "Leftovers" }],
  yields: {
    exp: 189,
    evHp: 2,
    evAtk: 0,
    evDef: 0,
    evSpa: 0,
    evSpd: 0,
    evSpe: 0,
  },
  tiers: ["OU"],
});

describe("PokemonOverview component", () => {
  it("renders basic info like abilities", () => {
    render(<PokemonOverview pokemon={mockPokemon} />);

    expect(screen.getByText("Immunity")).toBeInTheDocument();
    expect(screen.getByText("Thick Fat")).toBeInTheDocument();
    expect(screen.getByText("Gluttony")).toBeInTheDocument();
    expect(screen.getByText("Hidden")).toBeInTheDocument();
  });

  it("renders formatted height, weight, egg groups, EV yield, and held items", () => {
    render(<PokemonOverview pokemon={mockPokemon} />);

    expect(screen.getByText("Height")).toBeInTheDocument();
    expect(screen.getByText("2.1 m")).toBeInTheDocument();
    expect(screen.getByText("460.0 kg")).toBeInTheDocument();
    expect(screen.getByText("Monster")).toBeInTheDocument();
    expect(screen.getByText("Leftovers")).toBeInTheDocument();
    expect(screen.getByText("2 HP")).toBeInTheDocument();
    expect(screen.getByText("87.5% ♂")).toBeInTheDocument();
    expect(screen.getByText("12.5% ♀")).toBeInTheDocument();
  });

  it("handles empty heldItems array", () => {
    const p = createMockPokemon({ ...mockPokemon, heldItems: [] });
    render(<PokemonOverview pokemon={p} />);
    expect(screen.getAllByText("None").length).toBeGreaterThan(0);
  });

  it("handles genderless pokemon (genderRatio 255)", () => {
    const p = createMockPokemon({ ...mockPokemon, genderRatio: 255 });
    render(<PokemonOverview pokemon={p} />);
    expect(screen.getByText("Genderless")).toBeInTheDocument();
  });
});
