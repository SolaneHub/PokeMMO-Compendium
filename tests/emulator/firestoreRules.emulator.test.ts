import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

import rules from "../../firestore/firestore.rules?raw";

const PROJECT_ID = "demo-pokemmo-compendium";

let testEnv: RulesTestEnvironment;

function makeValidTeam(overrides: Record<string, unknown> = {}) {
  return {
    name: "Kanto E4 Rerun",
    region: "Kanto",
    members: [
      {
        name: "Cloyster",
        item: "Focus Sash",
        ability: "Skill Link",
        nature: "Adamant",
        evs: "252 Atk / 252 Spe",
        ivs: "31/31/31/x/31/31",
        moves: ["Shell Smash", "Icicle Spear", "Rock Blast", "Ice Shard"],
      },
    ],
    status: "draft",
    isPublic: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

describe("Firestore Security Rules (Emulator)", () => {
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

  describe("Users collection", () => {
    it("allows owner to create a valid user profile", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();
      await assertSucceeds(
        aliceDb.collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
        })
      );
    });

    it("denies creating a user profile with privilege escalation or ban fields", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();

      await assertFails(
        aliceDb.collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
          admin: true,
        })
      );

      await assertFails(
        aliceDb
          .collection("users")
          .doc("alice")
          .set({
            displayName: "Alice",
            email: "alice@example.com",
            createdAt: new Date(),
            permissions: ["manage_teams"],
          })
      );

      await assertFails(
        aliceDb.collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
          banned: false,
        })
      );
    });

    it("allows owner to update allowed profile fields and denies escalation updates", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await context.firestore().collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
        });
      });

      const aliceDb = testEnv.authenticatedContext("alice").firestore();

      await assertSucceeds(
        aliceDb.collection("users").doc("alice").update({
          displayName: "Alice Updated",
        })
      );

      await assertFails(
        aliceDb.collection("users").doc("alice").update({
          admin: true,
        })
      );

      await assertFails(
        aliceDb
          .collection("users")
          .doc("alice")
          .update({
            permissions: ["admin"],
          })
      );

      await assertFails(
        aliceDb.collection("users").doc("alice").update({
          banned: true,
        })
      );
    });

    it("denies arbitrary non-whitelisted fields on user create and update", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();

      await assertFails(
        aliceDb.collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
          arbitraryInjectedField: "malicious",
        })
      );

      await testEnv.withSecurityRulesDisabled(async (context) => {
        await context.firestore().collection("users").doc("alice").set({
          displayName: "Alice",
          email: "alice@example.com",
          createdAt: new Date(),
        });
      });

      await assertFails(
        aliceDb.collection("users").doc("alice").update({
          displayName: "Alice Updated",
          arbitraryInjectedField: "malicious",
        })
      );
    });
  });

  describe("Elite Four teams lifecycle", () => {
    it("allows owner to create draft or pending teams with isPublic: false", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();

      await assertSucceeds(
        aliceDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("team-draft")
          .set(makeValidTeam({ status: "draft", isPublic: false }))
      );

      await assertSucceeds(
        aliceDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("team-pending")
          .set(makeValidTeam({ status: "pending", isPublic: false }))
      );
    });

    it("denies creating a team with approved status, isPublic: true, or approvedBy", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();
      const teamsCol = aliceDb
        .collection("users")
        .doc("alice")
        .collection("elite_four_teams");

      await assertFails(
        teamsCol
          .doc("bad-approved")
          .set(makeValidTeam({ status: "approved", isPublic: false }))
      );

      await assertFails(
        teamsCol
          .doc("bad-public")
          .set(makeValidTeam({ status: "draft", isPublic: true }))
      );

      await assertFails(
        teamsCol
          .doc("bad-approved-by")
          .set(makeValidTeam({ approvedBy: "alice" }))
      );
    });

    it("denies owner update on an already approved team, while allowing admin approval", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        await context
          .firestore()
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("team-1")
          .set(makeValidTeam({ status: "pending", isPublic: false }));
      });

      const adminDb = testEnv
        .authenticatedContext("admin-1", { admin: true })
        .firestore();
      const aliceDb = testEnv.authenticatedContext("alice").firestore();

      await assertSucceeds(
        adminDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("team-1")
          .update({
            status: "approved",
            isPublic: true,
            approvedBy: "admin-1",
          })
      );

      await assertFails(
        aliceDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("team-1")
          .update({
            name: "Tampered After Approval",
            status: "draft",
            isPublic: false,
          })
      );
    });

    it("denies arbitrary non-whitelisted fields on elite_four_teams create and update", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();
      const teamsCol = aliceDb
        .collection("users")
        .doc("alice")
        .collection("elite_four_teams");

      await assertFails(
        teamsCol
          .doc("bad-extra-create")
          .set(makeValidTeam({ arbitraryField: "not-allowed" }))
      );

      await assertSucceeds(teamsCol.doc("valid-team").set(makeValidTeam()));

      await assertFails(
        teamsCol.doc("valid-team").update({
          name: "Updated Name",
          arbitraryField: "not-allowed",
        })
      );
    });

    it("denies creating or updating a team with spoofed userId or ownerId", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();
      const teamsCol = aliceDb
        .collection("users")
        .doc("alice")
        .collection("elite_four_teams");

      await assertFails(
        teamsCol
          .doc("spoof-user-id-create")
          .set(makeValidTeam({ userId: "bob" }))
      );

      await assertFails(
        teamsCol
          .doc("spoof-owner-id-create")
          .set(makeValidTeam({ ownerId: "bob" }))
      );

      await assertSucceeds(
        teamsCol
          .doc("valid-owned-team")
          .set(makeValidTeam({ userId: "alice", ownerId: "alice" }))
      );

      await assertFails(
        teamsCol.doc("valid-owned-team").update({
          userId: "bob",
        })
      );

      await assertFails(
        teamsCol.doc("valid-owned-team").update({
          ownerId: "bob",
        })
      );
    });

    it("denies creating or updating a team with non-timestamp createdAt or updatedAt", async () => {
      const aliceDb = testEnv.authenticatedContext("alice").firestore();
      const adminDb = testEnv
        .authenticatedContext("admin-1", { admin: true })
        .firestore();
      const teamsCol = aliceDb
        .collection("users")
        .doc("alice")
        .collection("elite_four_teams");

      await assertFails(
        teamsCol
          .doc("bad-created-at-create")
          .set(makeValidTeam({ createdAt: "2026-01-01T00:00:00Z" }))
      );

      await assertFails(
        teamsCol
          .doc("bad-updated-at-create")
          .set(makeValidTeam({ updatedAt: 1700000000000 }))
      );

      await assertSucceeds(
        teamsCol.doc("valid-timestamps-team").set(makeValidTeam())
      );

      await assertFails(
        teamsCol.doc("valid-timestamps-team").update({
          updatedAt: "2026-01-01T00:00:00Z",
        })
      );

      await assertFails(
        adminDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("valid-timestamps-team")
          .update({
            createdAt: "not-a-timestamp",
          })
      );
    });
  });

  describe("Public feed collectionGroup('elite_four_teams')", () => {
    it("allows reading public approved teams and denies reading private approved or draft/pending teams", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore();
        const aliceTeams = db
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams");

        await aliceTeams
          .doc("approved-public-team")
          .set(makeValidTeam({ status: "approved", isPublic: true }));
        await aliceTeams
          .doc("approved-private-team")
          .set(makeValidTeam({ status: "approved", isPublic: false }));
        await aliceTeams
          .doc("draft-team")
          .set(makeValidTeam({ status: "draft", isPublic: false }));
        await aliceTeams
          .doc("pending-team")
          .set(makeValidTeam({ status: "pending", isPublic: false }));
      });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      const bobDb = testEnv.authenticatedContext("bob").firestore();
      const adminDb = testEnv
        .authenticatedContext("admin-1", { admin: true })
        .firestore();

      await assertSucceeds(
        unauthDb
          .collectionGroup("elite_four_teams")
          .where("status", "==", "approved")
          .where("isPublic", "==", true)
          .get()
      );

      await assertFails(
        unauthDb
          .collectionGroup("elite_four_teams")
          .where("status", "==", "approved")
          .get()
      );

      await assertFails(
        unauthDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("approved-private-team")
          .get()
      );

      await assertFails(
        bobDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("approved-private-team")
          .get()
      );

      await assertSucceeds(
        adminDb
          .collection("users")
          .doc("alice")
          .collection("elite_four_teams")
          .doc("approved-private-team")
          .get()
      );

      await assertFails(
        bobDb
          .collectionGroup("elite_four_teams")
          .where("status", "==", "draft")
          .get()
      );

      await assertFails(
        bobDb
          .collectionGroup("elite_four_teams")
          .where("status", "==", "pending")
          .get()
      );
    });
  });

  describe("Static game data collections", () => {
    it("allows public read, denies non-admin write, and allows admin write", async () => {
      await testEnv.withSecurityRulesDisabled(async (context) => {
        const db = context.firestore();
        await db.collection("pokedex").doc("001").set({ name: "Bulbasaur" });
        await db.collection("moves").doc("tackle").set({ name: "Tackle" });
      });

      const unauthDb = testEnv.unauthenticatedContext().firestore();
      const userDb = testEnv.authenticatedContext("alice").firestore();
      const adminDb = testEnv
        .authenticatedContext("admin-1", { admin: true })
        .firestore();

      await assertSucceeds(unauthDb.collection("pokedex").doc("001").get());
      await assertSucceeds(unauthDb.collection("moves").doc("tackle").get());

      await assertFails(
        userDb.collection("pokedex").doc("001").set({ name: "Hacked" })
      );
      await assertFails(
        userDb.collection("moves").doc("tackle").set({ name: "Hacked" })
      );
      await assertFails(
        unauthDb.collection("pokedex").doc("002").set({ name: "Ivysaur" })
      );

      await assertSucceeds(
        adminDb.collection("pokedex").doc("002").set({ name: "Ivysaur" })
      );
      await assertSucceeds(
        adminDb.collection("moves").doc("growl").set({ name: "Growl" })
      );
    });
  });
});
