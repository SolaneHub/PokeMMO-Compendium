import { type RenderResult, render as rtlRender } from "@testing-library/react";
import { createElement, type ReactElement } from "react";
import { MemoryRouter } from "react-router-dom";
import { vi } from "vitest";
import { ConfirmationProvider } from "@/context/ConfirmationContext";
import { MovesProvider } from "@/context/MovesContext";
import { PokedexProvider } from "@/context/PokedexContext";
import { ToastProvider } from "@/context/ToastContext";
import { clearQueryCache } from "@/hooks/useDataQuery";
import * as movesService from "@/services/movesService";
import * as pokedexService from "@/services/pokedexService";
import * as teamsService from "@/services/teamsService";
import type { Move, Pokemon } from "@/types/pokemon";
import type { Team } from "@/types/teams";

import { createMockMove, createMockPokemon } from "./factories";

export const mockPokemonList: Pokemon[] = [
  createMockPokemon({
    id: 6,
    dexId: 6,
    name: "Charizard",
    types: ["Fire", "Flying"],
    catchRate: 45,
    baseStats: { hp: 78, atk: 84, def: 78, spa: 109, spd: 85, spe: 100 },
  }),
  createMockPokemon({
    id: 87,
    dexId: 87,
    name: "Dewgong",
    types: ["Water", "Ice"],
    catchRate: 75,
    baseStats: { hp: 90, atk: 70, def: 80, spa: 70, spd: 95, spe: 70 },
  }),
  createMockPokemon({
    id: 131,
    dexId: 131,
    name: "Lapras",
    types: ["Water", "Ice"],
    catchRate: 45,
    abilities: { main: ["Water Absorb", "Shell Armor"], hidden: "Hydration" },
    baseStats: { hp: 130, atk: 85, def: 80, spa: 85, spd: 95, spe: 60 },
    moves: [
      {
        id: 1,
        name: "Hydro Pump",
        learnMethod: "level",
        level: 40,
      },
      {
        id: 3,
        name: "Ice Beam",
        learnMethod: "level",
        level: 32,
      },
    ],
    locations: [
      {
        region: "Kanto",
        location: "Icefall Cave",
        type: "Surf",
        minLevel: 25,
        maxLevel: 35,
        season: "All",
        rarityMorning: "Rare",
        rarityDay: "Rare",
        rarityNight: "Rare",
      },
    ],
  }),
];

export const mockMovesList: Move[] = [
  createMockMove({ id: 1, name: "Hydro Pump", type: "Water" }),
  createMockMove({ id: 2, name: "Flamethrower", type: "Fire" }),
  createMockMove({ id: 3, name: "Ice Beam", type: "Ice" }),
];

export const mockTeamsList: Team[] = [
  {
    id: "team-kanto-elite4-lorelei",
    name: "Kanto E4 Speed Clear (Lorelei Counter)",
    region: "Kanto",
    status: "approved",
    isPublic: true,
    members: [
      {
        name: "Charizard",
        item: "Choice Specs",
        ability: "Solar Power",
        nature: "Timid",
        evs: "252 SpA / 4 SpD / 252 Spe",
        ivs: "31/0/31/31/31/31",
        moves: ["Flamethrower"],
      },
      null,
      null,
      null,
      null,
      null,
    ],
    enemyPools: {
      Lorelei: ["Dewgong", "Lapras"],
    },
    strategies: {
      Lorelei: {
        Dewgong: [
          {
            id: "step-1",
            type: "main",
            player: "Lead with Cloyster and use Shell Smash.",
            warning: "Watch out for Dewgong.",
            variations: [
              {
                name: "Opponent uses Surf",
                type: "step",
                steps: [
                  {
                    id: "step-1-var-1",
                    type: "main",
                    player: "Use Rock Blast to knock out Dewgong.",
                    variations: [],
                  },
                ],
              },
            ],
          },
        ],
      },
    },
  },
];

export function resetMockDatabase(): void {
  vi.restoreAllMocks();
  clearQueryCache();
}

export function setupMockDatabase(): void {
  vi.spyOn(pokedexService, "getPokedexSummary").mockResolvedValue(
    mockPokemonList
  );
  vi.spyOn(pokedexService, "getPokemonById").mockImplementation(async (id) => {
    return (
      mockPokemonList.find(
        (p) => p.id.toString() === id.toString() || p.name === id.toString()
      ) ?? null
    );
  });
  vi.spyOn(movesService, "getMoves").mockResolvedValue(mockMovesList);
  vi.spyOn(teamsService, "getAllApprovedTeams").mockResolvedValue(
    mockTeamsList
  );
  vi.spyOn(teamsService, "getUserTeams").mockResolvedValue(mockTeamsList);
}

export function renderWithAppProviders(
  ui: ReactElement,
  options?: { route?: string }
): RenderResult {
  const route = options?.route || "/";
  return rtlRender(
    createElement(
      MemoryRouter,
      { initialEntries: [route] },
      createElement(
        PokedexProvider,
        null,
        createElement(
          MovesProvider,
          null,
          createElement(
            ConfirmationProvider,
            null,
            createElement(ToastProvider, null, ui)
          )
        )
      )
    )
  );
}
