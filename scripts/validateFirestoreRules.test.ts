import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import {
  checkFirestoreIndexes,
  checkFirestoreRulesContent,
} from "./validateFirestoreRules";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const realRules = fs.readFileSync(
  path.join(rootDir, "firestore", "firestore.rules"),
  "utf-8"
);
const realIndexes = fs.readFileSync(
  path.join(rootDir, "firestore", "firestore.indexes.json"),
  "utf-8"
);

const EXPECTED_COLLECTIONS = [
  "users",
  "elite_four_teams",
  "pokedex",
  "super_trainers",
  "pickup",
  "boss_fights",
  "trainer_rerun",
  "moves",
  "raids",
];

describe("checkFirestoreRulesContent", () => {
  it("restituisce 0 errori fornendo il contenuto reale di firestore/firestore.rules e le 9 collezioni di common.ts", () => {
    const errors = checkFirestoreRulesContent(realRules, EXPECTED_COLLECTIONS);
    expect(errors).toEqual([]);
  });

  it("rileva l'assenza di rules_version = '2';", () => {
    const invalidRules = realRules.replace("rules_version = '2';", "");
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Manca l'header obbligatorio: rules_version = '2';"
    );
  });

  it("rileva l'assenza di service cloud.firestore", () => {
    const invalidRules = realRules.replace("service cloud.firestore", "");
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain("Manca la dichiarazione: service cloud.firestore");
  });

  it("rileva parentesi graffe sbilanciate", () => {
    const invalidRules = `${realRules}\n}`;
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(
      errors.some((err) => err.includes("Parentesi graffe sbilanciate"))
    ).toBe(true);
  });

  it("rileva la mancata copertura di una collezione attesa", () => {
    const errors = checkFirestoreRulesContent(realRules, [
      ...EXPECTED_COLLECTIONS,
      "uncovered_collection",
    ]);
    expect(errors).toContain(
      "Collezione 'uncovered_collection' non coperta da alcuna regola match in firestore.rules"
    );
  });

  it("rileva una scrittura pubblica incondizionata (allow write: if true;)", () => {
    const invalidRules = realRules.replace(
      "allow write: if isAdmin();",
      "allow write: if true;"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Trovata regola con scrittura pubblica incondizionata (allow write/create/update/delete: if true;)"
    );
  });

  it("rileva una collezione statica non protetta con isAdmin()", () => {
    const invalidRules = realRules.replace(
      "allow write: if isAdmin();",
      "allow write: if request.auth != null;"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(
      errors.some((err) =>
        err.includes(
          "non protetta in scrittura con 'allow write: if isAdmin();'"
        )
      )
    ).toBe(true);
  });
});

describe("checkFirestoreIndexes", () => {
  it("restituisce 0 errori fornendo il contenuto reale di firestore/firestore.indexes.json", () => {
    const errors = checkFirestoreIndexes(realIndexes);
    expect(errors).toEqual([]);
  });

  it("rileva JSON non valido", () => {
    const errors = checkFirestoreIndexes("{ invalid json");
    expect(errors).toEqual([
      "firestore/firestore.indexes.json non è un JSON valido",
    ]);
  });

  it("rileva l'assenza dell'indice COLLECTION_GROUP ['status', 'isPublic']", () => {
    const parsed = JSON.parse(realIndexes) as {
      indexes: Array<{ fields: Array<{ fieldPath: string }> }>;
      fieldOverrides: unknown[];
    };
    parsed.indexes = parsed.indexes.filter((idx) => idx.fields.length !== 2);
    const errors = checkFirestoreIndexes(JSON.stringify(parsed));
    expect(errors).toContain(
      "Manca l'indice COLLECTION_GROUP su elite_four_teams per ['status', 'isPublic']"
    );
  });

  it("rileva l'assenza dell'indice COLLECTION_GROUP ['status', 'isPublic', '__name__']", () => {
    const parsed = JSON.parse(realIndexes) as {
      indexes: Array<{ fields: Array<{ fieldPath: string }> }>;
      fieldOverrides: unknown[];
    };
    parsed.indexes = parsed.indexes.filter((idx) => idx.fields.length !== 3);
    const errors = checkFirestoreIndexes(JSON.stringify(parsed));
    expect(errors).toContain(
      "Manca l'indice COLLECTION_GROUP su elite_four_teams per ['status', 'isPublic', '__name__']"
    );
  });

  it("rileva l'assenza di fieldOverrides su elite_four_teams.status", () => {
    const parsed = JSON.parse(realIndexes) as {
      indexes: unknown[];
      fieldOverrides: unknown[];
    };
    parsed.fieldOverrides = [];
    const errors = checkFirestoreIndexes(JSON.stringify(parsed));
    expect(errors).toContain(
      "Manca fieldOverrides su elite_four_teams.status in firestore.indexes.json"
    );
  });
});
