import {
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  createUserWithEmailAndPassword,
  signInWithCustomToken,
  signInWithEmailAndPassword,
} from "firebase/auth";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";

import { auth } from "@/firebase/config";
import {
  deleteMove,
  getMoves,
  replaceAllMoves,
  saveMove,
} from "@/firebase/services/movesService";
import {
  deletePokedexEntry,
  getPokedexData,
  getPokedexSummary,
  getPokemonById,
  replaceAllPokedex,
  savePokedexEntry,
} from "@/firebase/services/pokedexService";
import type { Move, Pokemon } from "@/types/pokemon";

import rules from "../../firestore/firestore.rules?raw";

const PROJECT_ID = "demo-pokemmo-compendium";

let testEnv: RulesTestEnvironment;

function buildPokemon(id: number, name: string): Pokemon {
  return {
    id,
    dexId: id,
    name,
    types: ["Normal"],
    obtainable: true,
    expType: "Medium Fast",
    catchRate: 45,
    genderRatio: 127,
    height: 7,
    weight: 69,
    eggGroups: ["Monster"],
    abilities: {
      main: ["Overgrow"],
      hidden: "Chlorophyll",
    },
    baseStats: {
      hp: 45,
      atk: 49,
      def: 49,
      spa: 65,
      spd: 65,
      spe: 45,
    },
    yields: {
      exp: 64,
      evHp: 0,
      evAtk: 0,
      evDef: 0,
      evSpa: 1,
      evSpd: 0,
      evSpe: 0,
    },
    tiers: ["LC"],
    heldItems: [],
    evolutions: [],
    moves: [
      {
        id: 33,
        name: "Tackle",
        learnMethod: "level",
        level: 1,
      },
    ],
    locations: [
      {
        region: "Kanto",
        location: "Pallet Town",
        type: "Grass",
        minLevel: 5,
        maxLevel: 5,
        season: "Any",
        rarityMorning: "Rare",
        rarityDay: "Rare",
        rarityNight: "Rare",
      },
    ],
  };
}

function buildMove(id: number, name: string): Move {
  return {
    id,
    name,
    type: "Normal",
    category: "Physical",
    power: 40,
    accuracy: 100,
    pp: 35,
    priority: 0,
    targetType: 0,
    trueDamage: false,
  };
}

async function signInAsNonAdmin() {
  const email = "catalog-non-admin@example.com";
  const password = "password123";
  try {
    await createUserWithEmailAndPassword(auth, email, password);
  } catch {
    await signInWithEmailAndPassword(auth, email, password);
  }
}

async function signInAsAdmin() {
  const toBase64Url = (obj: Record<string, unknown>) =>
    btoa(JSON.stringify(obj))
      .replaceAll("+", "-")
      .replaceAll("/", "_")
      .replace(/=+$/, "");
  const now = Math.floor(Date.now() / 1000);
  const header = toBase64Url({ alg: "none", typ: "JWT" });
  const payload = toBase64Url({
    aud: "https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit",
    iss: `firebase-adminsdk@${PROJECT_ID}.iam.gserviceaccount.com`,
    sub: `firebase-adminsdk@${PROJECT_ID}.iam.gserviceaccount.com`,
    iat: now,
    exp: now + 3600,
    uid: "admin-emulator",
    claims: { admin: true },
  });
  await signInWithCustomToken(auth, `${header}.${payload}.`);
}

async function expectPermissionDenied(operation: Promise<unknown>) {
  await expect(operation).rejects.toMatchObject({
    code: "permission-denied",
  });
}

describe("pokedexService & movesService with Firestore Lite & Auth Emulator", () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: "127.0.0.1",
        port: 8080,
      },
    });
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it("rejects catalog writes with permission-denied for non-admin users", async () => {
    await signInAsNonAdmin();

    const samplePokemon = buildPokemon(1, "Bulbasaur");
    const sampleMove = buildMove(33, "Tackle");

    await expectPermissionDenied(savePokedexEntry(samplePokemon));
    await expectPermissionDenied(replaceAllPokedex([samplePokemon]));
    await expectPermissionDenied(saveMove(sampleMove));
    await expectPermissionDenied(replaceAllMoves([sampleMove]));
  });

  it("replaces pokedex collection, deletes stale docs, regenerates _summary, and reads via getPokedexSummary", async () => {
    await signInAsAdmin();

    const stalePokemon = buildPokemon(999, "StaleMon");
    await savePokedexEntry(stalePokemon);
    expect(await getPokemonById(999)).not.toBeNull();

    const bulbasaur = buildPokemon(1, "Bulbasaur");
    const charmander = buildPokemon(4, "Charmander");

    const writtenCount = await replaceAllPokedex([bulbasaur, charmander]);
    expect(writtenCount).toBe(2);

    // Stale document must be deleted
    expect(await getPokemonById(999)).toBeNull();

    // New documents must exist with full details
    const fetchedBulbasaur = await getPokemonById(1);
    expect(fetchedBulbasaur?.name).toBe("Bulbasaur");
    expect(fetchedBulbasaur?.moves).toHaveLength(1);
    expect(fetchedBulbasaur?.locations).toHaveLength(1);

    // _summary document must exist and getPokedexSummary must return lightweight entries
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const summarySnap = await context
        .firestore()
        .collection("pokedex")
        .doc("_summary")
        .get();
      expect(summarySnap.exists).toBe(true);
    });

    const summary = await getPokedexSummary();
    expect(summary).toHaveLength(2);
    expect(summary.map((p) => p.id)).toEqual([1, 4]);
    for (const entry of summary) {
      expect(entry.moves).toEqual([]);
      expect(entry.locations).toEqual([]);
    }
  });

  it("replaces moves collection, deletes stale docs, regenerates _summary, and reads via getMoves", async () => {
    await signInAsAdmin();

    const staleMove = buildMove(9999, "StaleMove");
    await saveMove(staleMove);

    const tackle = buildMove(33, "Tackle");
    const flamethrower: Move = {
      ...buildMove(53, "Flamethrower"),
      type: "Fire",
      category: "Special",
      power: 90,
      pp: 15,
    };

    const writtenCount = await replaceAllMoves([tackle, flamethrower]);
    expect(writtenCount).toBe(2);

    // Stale document must be deleted and _summary regenerated
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const staleSnap = await db.collection("moves").doc("9999").get();
      expect(staleSnap.exists).toBe(false);

      const summarySnap = await db.collection("moves").doc("_summary").get();
      expect(summarySnap.exists).toBe(true);
    });

    const moves = await getMoves();
    expect(moves.map((m) => m.name)).toEqual(["Flamethrower", "Tackle"]);
    expect(moves.find((m) => m.id === 9999)).toBeUndefined();
  });

  it("validates required inputs, deletes entries, and handles empty/malformed replaceAll payloads", async () => {
    await signInAsAdmin();

    const invalidPokemon = buildPokemon(0, "NoId");
    await expect(savePokedexEntry(invalidPokemon)).rejects.toThrow(
      "Valid numeric Pokemon ID is required"
    );
    await expect(savePokedexEntry(buildPokemon(1, ""))).rejects.toThrow(
      "Pokemon name is required"
    );

    const invalidMove = buildMove(0, "NoId");
    await expect(saveMove(invalidMove)).rejects.toThrow(
      "Valid numeric Move ID is required"
    );
    await expect(saveMove(buildMove(33, ""))).rejects.toThrow(
      "Move name is required"
    );

    expect(await replaceAllMoves([])).toBe(0);
    await expect(
      replaceAllMoves([
        buildMove(33, "Tackle"),
        { id: "bad" } as unknown as Move,
      ])
    ).rejects.toThrow();
    await expect(
      replaceAllPokedex([
        buildPokemon(1, "Bulbasaur"),
        { id: "bad" } as unknown as Pokemon,
      ])
    ).rejects.toThrow();

    await savePokedexEntry(buildPokemon(25, "Pikachu"));
    expect(await getPokemonById(25)).not.toBeNull();
    await deletePokedexEntry(25);
    expect(await getPokemonById(25)).toBeNull();

    await saveMove(buildMove(85, "Thunderbolt"));
    await deleteMove(85);
    const movesAfterDelete = await getMoves();
    expect(movesAfterDelete.find((m) => m.id === 85)).toBeUndefined();
  });

  it("falls back to collection query when _summary is missing or malformed and discards invalid Zod docs", async () => {
    await signInAsAdmin();

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await db.collection("pokedex").doc("1").set(buildPokemon(1, "Bulbasaur"));
      await db
        .collection("pokedex")
        .doc("invalid-mon")
        .set({ id: "invalid-1", name: 12345, types: "NotAnArray" });
      await db
        .collection("pokedex")
        .doc("_summary")
        .set({ pokemonList: "not-an-array" });

      await db.collection("moves").doc("33").set(buildMove(33, "Tackle"));
      await db
        .collection("moves")
        .doc("invalid-move")
        .set({ id: "invalid", name: 123 });
    });

    const pokedex = await getPokedexData();
    expect(pokedex.map((p) => p.name)).toEqual(["Bulbasaur"]);
    expect(await getPokemonById("invalid-mon")).toBeNull();

    const summary = await getPokedexSummary();
    expect(summary.map((p) => p.name)).toEqual(["Bulbasaur"]);

    const moves = await getMoves();
    expect(moves.map((m) => m.name)).toEqual(["Tackle"]);
  });

  it("fails before writing or deleting individual docs when _summary exceeds byte budget", async () => {
    await signInAsAdmin();

    const existingPokemon = buildPokemon(1, "Bulbasaur");
    await savePokedexEntry(existingPokemon);

    const oversizedPokemon = buildPokemon(2, "A".repeat(900_000));

    await expect(replaceAllPokedex([oversizedPokemon])).rejects.toThrow(
      "exceeds size budget"
    );

    // Individual document must not be written and existing doc must not be deleted
    expect(await getPokemonById(2)).toBeNull();
    expect((await getPokemonById(1))?.name).toBe("Bulbasaur");

    await expect(
      savePokedexEntry(oversizedPokemon, [existingPokemon])
    ).rejects.toThrow("exceeds size budget");

    expect(await getPokemonById(2)).toBeNull();
  });
});
