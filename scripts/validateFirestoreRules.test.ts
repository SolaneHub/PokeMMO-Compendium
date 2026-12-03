import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { checkFirestoreRulesContent } from "./validateFirestoreRules";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");
const realRules = fs.readFileSync(
  path.join(rootDir, "firestore", "firestore.rules"),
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

  it("rileva campi mancanti nella funzione notUpdating (es. rimozione di 'admin' o 'banned')", () => {
    const invalidRules = realRules.replaceAll("'banned'", "'otherField'");
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Campi protetti incompleti in notUpdating: richiesti admin, role, permissions, createdAt, banned"
    );
  });

  it("rileva lettura pubblica incondizionata su /users/{userId}", () => {
    const invalidRules = realRules.replace(
      "allow read: if isOwner(userId) || isAdmin();",
      "allow read: if true;"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Rilevata lettura pubblica non protetta su /users/{userId}"
    );
  });

  it("rileva la mancanza di divieto esplicito su permissions o banned in create /users/{userId}", () => {
    const invalidRules = realRules.replace(
      "!('permissions' in request.resource.data) &&",
      ""
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regola create in /users/{userId} non vieta esplicitamente il campo 'permissions'"
    );
  });

  it("rileva l'assenza di validazione isValidUserProfileFields su create/update di /users/{userId}", () => {
    const invalidRules = realRules.replace(
      "isValidUserProfileFields(request.resource.data);",
      "true;"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regole create/update in /users/{userId} devono validare displayName ed email tramite isValidUserProfileFields"
    );
  });

  it("rileva la mancanza dei campi obbligatori hasAll in create elite_four_teams", () => {
    const invalidRules = realRules.replace(
      "request.resource.data.keys().hasAll(['name', 'members', 'status', 'isPublic']) &&",
      ""
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regola create in elite_four_teams deve richiedere ['name', 'members', 'status', 'isPublic']"
    );
  });

  it("rileva la mancanza di blocco su campi riservati (adminNotes, approvedBy) in create elite_four_teams", () => {
    const invalidRules = realRules.replace(
      "!('adminNotes' in request.resource.data) &&",
      ""
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regola create in elite_four_teams non vieta esplicitamente il campo riservato 'adminNotes'"
    );
  });

  it("rileva la rimozione del blocco su team già approved in update elite_four_teams", () => {
    const invalidRules = realRules.replace(
      "resource.data.status != 'approved' &&",
      ""
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regola update in elite_four_teams deve bloccare la modifica di team già 'approved'"
    );
  });

  it("rileva l'assenza di validazione isValidTeamFields su create/update di elite_four_teams", () => {
    const invalidRules = realRules.replace(
      "isValidTeamFields(request.resource.data) &&",
      "true &&"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regole create/update in elite_four_teams devono validare name e members tramite isValidTeamFields"
    );
  });

  it("rileva l'assenza di isPublic == true nella regola collectionGroup elite_four_teams", () => {
    const invalidRules = realRules.replace(
      "resource.data.status == 'approved' && resource.data.isPublic == true",
      "resource.data.status == 'approved'"
    );
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regola collectionGroup elite_four_teams deve richiedere sia status == 'approved' che isPublic == true"
    );
  });

  it("rileva l'assenza di hasOnly su /users/{userId} e su elite_four_teams", () => {
    const invalidRules = realRules.replaceAll(".hasOnly(", ".hasAny(");
    const errors = checkFirestoreRulesContent(
      invalidRules,
      EXPECTED_COLLECTIONS
    );
    expect(errors).toContain(
      "Regole create/update in /users/{userId} devono limitare i campi consentiti tramite hasOnly"
    );
    expect(errors).toContain(
      "Regole create/update in elite_four_teams devono limitare i campi consentiti tramite hasOnly"
    );
  });
});
