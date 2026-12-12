import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getMoves } from "@/services/movesService";
import { getPokedexSummary, getPokemonById } from "@/services/pokedexService";
import {
  createUserTeam,
  deleteUserTeam,
  getTeams,
  getUserTeam,
  updateUserTeam,
} from "@/services/teamsService";

const validPokemonPayload = {
  id: 25,
  dexId: 25,
  name: "Pikachu",
  types: ["Electric"],
  obtainable: true,
  expType: "Medium Fast",
  catchRate: 190,
  genderRatio: 127,
  height: 4,
  weight: 60,
  eggGroups: ["Field", "Fairy"],
  abilities: { main: ["Static"], hidden: "Lightning Rod" },
  baseStats: { hp: 35, atk: 55, def: 40, spa: 50, spd: 50, spe: 90 },
  yields: {
    exp: 112,
    evHp: 0,
    evAtk: 0,
    evDef: 0,
    evSpa: 0,
    evSpd: 0,
    evSpe: 2,
  },
  tiers: ["NU"],
  heldItems: [],
  evolutions: [],
  moves: [],
  locations: [],
};

const validMovesPayload = [
  {
    id: 85,
    name: "Thunderbolt",
    type: "Electric",
    category: "Special",
    power: 90,
    accuracy: 100,
    pp: 15,
  },
  {
    id: 33,
    name: "Agility",
    type: "Psychic",
    category: "Status",
    power: 0,
    accuracy: 0,
    pp: 30,
  },
];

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

describe("Services integration tests", () => {
  const fetchSpy = vi.fn<typeof fetch>();
  const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

  beforeEach(() => {
    fetchSpy.mockReset();
    warnSpy.mockClear();
    vi.stubGlobal("fetch", fetchSpy);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  describe("pokedexService", () => {
    it("loads valid pokedex summary", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse([validPokemonPayload]));

      const result = await getPokedexSummary();

      expect(fetchSpy).toHaveBeenCalledTimes(1);
      expect(fetchSpy.mock.calls[0]?.[0]).toMatch(
        /data\/pokedex-summary\.json$/
      );
      expect(result).toHaveLength(1);
      expect(result[0]?.name).toBe("Pikachu");
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it("returns empty array and warns when pokedex summary payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      const result = await getPokedexSummary();

      expect(result).toEqual([]);
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it("throws on HTTP 500 when loading pokedex summary", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getPokedexSummary()).rejects.toThrow(
        "Failed to load pokedex summary: 500"
      );
    });

    it("loads a valid pokemon by ID", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse(validPokemonPayload));

      const result = await getPokemonById(25);

      expect(fetchSpy.mock.calls[0]?.[0]).toMatch(/data\/pokemon\/25\.json$/);
      expect(result?.name).toBe("Pikachu");
      expect(result?.id).toBe(25);
    });

    it("returns null on 404 for getPokemonById", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Not Found", { status: 404 })
      );

      const result = await getPokemonById(99999);
      expect(result).toBeNull();
    });

    it("throws on HTTP 500 for getPokemonById", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Server Error", { status: 500 })
      );

      await expect(getPokemonById(25)).rejects.toThrow(
        "Failed to load pokemon 25: 500"
      );
    });

    it("returns null and warns when getPokemonById receives non-object payload", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse(["not-an-object"]));

      const result = await getPokemonById(25);
      expect(result).toBeNull();
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });
  });

  describe("movesService", () => {
    it("loads moves sorted alphabetically", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse(validMovesPayload));

      const moves = await getMoves();

      expect(fetchSpy.mock.calls[0]?.[0]).toMatch(/data\/moves\.json$/);
      expect(moves.map((m) => m.name)).toEqual(["Agility", "Thunderbolt"]);
      expect(warnSpy).not.toHaveBeenCalled();
    });

    it("returns empty array and warns when moves payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      const moves = await getMoves();

      expect(moves).toEqual([]);
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it("throws on HTTP 500 when loading moves", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getMoves()).rejects.toThrow("Failed to load moves: 500");
    });
  });

  describe("teamsService", () => {
    it("loads approved/user teams and finds by ID", async () => {
      fetchSpy
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]));

      const teams = await getTeams();
      expect(teams).toHaveLength(1);
      expect(teams[0]?.id).toBe("kanto-clear");
      expect(warnSpy).not.toHaveBeenCalled();

      const found = await getUserTeam("kanto-clear");
      expect(found?.name).toBe("Kanto Clear");

      const missing = await getUserTeam("non-existent");
      expect(missing).toBeNull();
    });

    it("returns empty array and warns when teams payload is not an array", async () => {
      fetchSpy.mockResolvedValueOnce(mockJsonResponse({ invalid: true }));

      const teams = await getTeams();

      expect(teams).toEqual([]);
      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it("throws on HTTP 500 when loading teams", async () => {
      fetchSpy.mockResolvedValueOnce(
        new Response("Internal Server Error", { status: 500 })
      );

      await expect(getTeams()).rejects.toThrow("Failed to load teams: 500");
    });

    it("persists teams in DEV mode via POST /__local-api/teams", async () => {
      fetchSpy
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(mockJsonResponse({ ok: true }, 200))
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(mockJsonResponse({ ok: true }, 200))
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(mockJsonResponse({ ok: true }, 200));

      const createdId = await createUserTeam({
        ...validTeamPayload,
        id: "new-team",
        name: "New Team",
      });
      expect(createdId).toBe("new-team");
      expect(fetchSpy.mock.calls[1]?.[0]).toBe("/__local-api/teams");
      expect(fetchSpy.mock.calls[1]?.[1]?.method).toBe("POST");

      await updateUserTeam("kanto-clear", { name: "Updated Kanto" });
      expect(fetchSpy.mock.calls[3]?.[0]).toBe("/__local-api/teams");

      await deleteUserTeam("kanto-clear");
      expect(fetchSpy.mock.calls[5]?.[0]).toBe("/__local-api/teams");
    });

    it("throws if persistTeams receives HTTP 500 in DEV mode", async () => {
      fetchSpy
        .mockResolvedValueOnce(mockJsonResponse([validTeamPayload]))
        .mockResolvedValueOnce(new Response("Disk Error", { status: 500 }));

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

      // Should reject immediately without fetching or POSTing
      expect(fetchSpy).not.toHaveBeenCalled();
    });
  });
});
