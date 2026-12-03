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
  getMoves,
  replaceAllMoves,
  saveMove,
} from "@/firebase/services/movesService";
import {
  getPokedexSummary,
  getPokemonById,
  replaceAllPokedex,
  savePokedexEntry,
} from "@/firebase/services/pokedexService";
import type { Move, Pokemon } from "@/types/pokemon";

import rules from "../../../firestore/firestore.rules?raw";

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
});
