import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getMoves } from "@/services/movesService";
import { getPokedexSummary, getPokemonById } from "@/services/pokedexService";
import {
  createUserTeam,
  deleteUserTeam,
  getTeams,
} from "@/services/teamsService";

const validTeamPayload = {
  id: "kanto-clear",
  name: "Kanto Clear",
  region: "Kanto",
  members: [
    {
      name: "Pikachu",
      item: "Light Ball",
      ability: "Static",
      nature: "Timid",
      evs: "252 SpA / 4 SpD / 252 Spe",
      ivs: "31/0/31/31/31/31",
      moves: ["Thunderbolt"],
    },
    null,
    null,
    null,
    null,
    null,
  ],
};

function mockJsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

describe("Services contract edge cases", () => {
  const fetchSpy = vi.fn<typeof fetch>();

  beforeEach(() => {
    fetchSpy.mockReset();
    vi.stubGlobal("fetch", fetchSpy);
    vi.spyOn(console, "warn").mockImplementation(() => {
      // Suppress expected service warnings in tests
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe("pokedexService", () => {
    it("returns empty array when pokedex summary payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      await expect(getPokedexSummary()).resolves.toEqual([]);
    });

    it("throws on HTTP 500 when loading pokedex summary", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getPokedexSummary()).rejects.toThrow(
        "Failed to load pokedex summary: 500"
      );
    });

    it("returns null on 404 for getPokemonById", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Not Found", { status: 404 })
      );

      await expect(getPokemonById(99_999)).resolves.toBeNull();
    });

    it("throws on HTTP 500 for getPokemonById", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Server Error", { status: 500 })
      );

      await expect(getPokemonById(25)).rejects.toThrow(
        "Failed to load pokemon 25: 500"
      );
    });

    it("returns null when getPokemonById receives non-object payload", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse(["not-an-object"]));

      await expect(getPokemonById(25)).resolves.toBeNull();
    });
  });

  describe("movesService", () => {
    it("returns empty array when moves payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      await expect(getMoves()).resolves.toEqual([]);
    });

    it("throws on HTTP 500 when loading moves", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getMoves()).rejects.toThrow("Failed to load moves: 500");
    });
  });

  describe("teamsService", () => {
    it("returns empty array when teams payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      await expect(getTeams()).resolves.toEqual([]);
    });

    it("returns teams sorted alphabetically by name", async () => {
      fetchSpy.mockResolvedValueOnce(
        mockJsonResponse([
          { ...validTeamPayload, id: "t-z", name: "Wild Taste" },
          { ...validTeamPayload, id: "t-b", name: "burning fist" },
          { ...validTeamPayload, id: "t-a", name: "Balanced Nightmare" },
          { ...validTeamPayload, id: "t-r", name: "Reckless" },
        ])
      );

      const teams = await getTeams();
      expect(teams.map((t) => t.name)).toEqual([
        "Balanced Nightmare",
        "burning fist",
        "Reckless",
        "Wild Taste",
      ]);
    });

    it("throws on HTTP 500 when loading teams", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getTeams()).rejects.toThrow("Failed to load teams: 500");
    });

    it("throws if persistTeams receives HTTP 500 in DEV mode", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Disk Error", { status: 500 })
      );

      await expect(deleteUserTeam("kanto-clear")).rejects.toThrow(
        "Failed to save teams to disk: 500"
      );
    });

    it("rejects persistTeams outside of DEV mode", async () => {
      vi.stubEnv("DEV", false);

      await expect(
        createUserTeam({
          ...validTeamPayload,
          id: "prod-attempt",
        })
      ).rejects.toThrow(
        "Team persistence is only available in development mode."
      );
    });
  });
});
