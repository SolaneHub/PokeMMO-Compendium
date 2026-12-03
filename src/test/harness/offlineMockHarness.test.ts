import {
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  startAfter,
} from "firebase/firestore/lite";
import { describe, expect, it } from "vitest";

import { db } from "@/firebase/config";
import { BossFightSchema } from "@/types/bossFights";
import { PickupRegionSchema } from "@/types/pickup";
import { MoveMasterSchema, PokemonSchema } from "@/types/pokemon";
import { RaidSchema } from "@/types/raids";
import { SuperTrainerSchema } from "@/types/superTrainers";
import { TeamSchema } from "@/types/teams";
import { TrainerRerunDataSchema } from "@/types/trainerRerun";

import {
  createFirestoreQuerySnapshotFromMock,
  getMockDatabaseState,
  mockApprovedTeams,
  mockBossFightsList,
  mockMovesList,
  mockPickupRegionsList,
  mockPokemonList,
  mockRaidsList,
  mockSuperTrainersList,
  mockTrainerRerunData,
  resetMockDatabase,
  setupMockDatabase,
  wireMockDatabaseToFirestore,
} from "./offlineMockHarness";

describe("offlineMockHarness", () => {
  it("validates 5 pokemon items against PokemonSchema", () => {
    expect(mockPokemonList).toHaveLength(5);
    for (const pokemon of mockPokemonList) {
      expect(PokemonSchema.safeParse(pokemon).success).toBe(true);
      expect(pokemon.name).toBeDefined();
      expect(pokemon.types.length).toBeGreaterThan(0);
      expect(pokemon.abilities.main.length).toBeGreaterThan(0);
      expect(pokemon.moves.length).toBeGreaterThan(0);
      expect(pokemon.catchRate).not.toBeNull();
      expect(pokemon.eggGroups).toBeDefined();
    }
  });

  it("validates 2 community teams against TeamSchema with Lorelei/Dewgong", () => {
    expect(mockApprovedTeams).toHaveLength(2);
    for (const team of mockApprovedTeams) {
      expect(TeamSchema.safeParse(team).success).toBe(true);
      expect(team.status).toBe("approved");
      expect(team.isPublic).toBe(true);
    }

    const loreleiTeam = mockApprovedTeams.find(
      (t) => t.id === "team-kanto-elite4-lorelei"
    );
    expect(loreleiTeam).toBeDefined();
    expect(loreleiTeam?.region).toBe("Kanto");
    expect(loreleiTeam?.enemyPools?.["Lorelei"]).toContain("Dewgong");

    const dewgongStrategy = loreleiTeam?.strategies?.["Lorelei"]?.["Dewgong"];
    expect(dewgongStrategy).toBeDefined();
    expect(dewgongStrategy?.length).toBeGreaterThan(0);
    expect(dewgongStrategy?.[0]?.variations?.length).toBeGreaterThan(0);
  });

  it("validates move master items against MoveMasterSchema", () => {
    expect(mockMovesList.length).toBeGreaterThan(0);
    for (const move of mockMovesList) {
      expect(MoveMasterSchema.safeParse(move).success).toBe(true);
      expect(move.name).toBeDefined();
      expect(move.type).toBeDefined();
      expect(move.category).toBeDefined();
    }
  });

  it("populates and resets in-memory mock database", () => {
    const state = setupMockDatabase();
    expect(state.pokemon.size).toBeGreaterThan(0);
    expect(state.teams.size).toBe(2);
    expect(state.moves.size).toBeGreaterThan(0);
    expect(state.pokemon.get("Dewgong")).toBeDefined();
    expect(state.teams.get("team-kanto-elite4-lorelei")).toBeDefined();

    const snapshot = createFirestoreQuerySnapshotFromMock("elite_four_teams");
    expect(snapshot.empty).toBe(false);
    expect(snapshot.docs.length).toBe(2);

    resetMockDatabase();
    const clearedState = getMockDatabaseState();
    expect(clearedState.pokemon.size).toBe(0);
    expect(clearedState.teams.size).toBe(0);
    expect(clearedState.moves.size).toBe(0);
    expect(clearedState.rawCollections.size).toBe(0);
  });

  it("validates guide fixtures against Zod schemas and populates rawCollections", () => {
    expect(mockBossFightsList.length).toBeGreaterThan(0);
    for (const bf of mockBossFightsList) {
      expect(BossFightSchema.safeParse(bf).success).toBe(true);
    }

    expect(mockSuperTrainersList.length).toBeGreaterThan(0);
    for (const st of mockSuperTrainersList) {
      expect(SuperTrainerSchema.safeParse(st).success).toBe(true);
    }

    expect(mockRaidsList.length).toBeGreaterThan(0);
    for (const raid of mockRaidsList) {
      expect(RaidSchema.safeParse(raid).success).toBe(true);
    }

    expect(mockPickupRegionsList.length).toBeGreaterThan(0);
    for (const region of mockPickupRegionsList) {
      expect(PickupRegionSchema.safeParse(region).success).toBe(true);
    }

    expect(TrainerRerunDataSchema.safeParse(mockTrainerRerunData).success).toBe(
      true
    );

    const state = setupMockDatabase();
    expect(state.rawCollections.get("boss_fights")?.size).toBe(
      mockBossFightsList.length
    );
    expect(state.rawCollections.get("super_trainers")?.size).toBe(
      mockSuperTrainersList.length
    );
    expect(state.rawCollections.get("raids")?.size).toBe(mockRaidsList.length);
    expect(state.rawCollections.get("pickup")?.size).toBe(
      mockPickupRegionsList.length
    );
    expect(
      state.rawCollections.get("trainer_rerun")?.get("main")
    ).toBeDefined();
  });

  it("supports orderBy and startAfter in wired Firestore queries", async () => {
    setupMockDatabase();
    wireMockDatabaseToFirestore();

    const movesAscSnap = await getDocs(
      query(collection(db, "moves"), orderBy("name", "asc"), limit(2))
    );
    expect(movesAscSnap.docs).toHaveLength(2);
    const firstName =
      (movesAscSnap.docs[0]?.data() as { name: string } | undefined)?.name ??
      "";
    const secondName =
      (movesAscSnap.docs[1]?.data() as { name: string } | undefined)?.name ??
      "";
    expect(firstName.localeCompare(secondName)).toBeLessThan(0);

    const nextPageSnap = await getDocs(
      query(
        collection(db, "moves"),
        orderBy("name", "asc"),
        startAfter(secondName),
        limit(2)
      )
    );
    expect(nextPageSnap.docs.length).toBeGreaterThan(0);
    const thirdName =
      (nextPageSnap.docs[0]?.data() as { name: string } | undefined)?.name ??
      "";
    expect(secondName.localeCompare(thirdName)).toBeLessThan(0);

    const descSnap = createFirestoreQuerySnapshotFromMock("raids", {
      constraints: [{ type: "orderBy", field: "stars", direction: "desc" }],
    });
    const stars = descSnap.docs.map(
      (d) => (d.data() as { stars: number }).stars
    );
    expect(stars[0]).toBeGreaterThanOrEqual(stars[1] ?? 0);

    const afterDocSnap = createFirestoreQuerySnapshotFromMock("moves", {
      constraints: [
        { type: "orderBy", field: "name", direction: "asc" },
        { type: "startAfter", values: [movesAscSnap.docs[0]] },
      ],
    });
    expect(
      (afterDocSnap.docs[0]?.data() as { name: string } | undefined)?.name
    ).toBe(secondName);
  });
});
