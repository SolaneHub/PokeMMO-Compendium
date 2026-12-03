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
  createUserTeam,
  deleteUserTeam,
  getPublicApprovedTeams,
  getTeamsByStatus,
  getUserTeam,
  getUserTeams,
  updateTeamStatus,
  updateUserTeam,
} from "@/firebase/services/teamsService";
import type { Team } from "@/types/teams";

import rules from "../../firestore/firestore.rules?raw";

const PROJECT_ID = "demo-pokemmo-compendium";

let testEnv: RulesTestEnvironment;
let signedInUid: string;

function buildTeamInput(name: string): Partial<Team> {
  return {
    name,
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
  };
}

describe("teamsService with Firestore Lite & Auth Emulator", () => {
  beforeAll(async () => {
    testEnv = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules,
        host: "127.0.0.1",
        port: 8080,
      },
    });

    const email = "emulator-trainer@example.com";
    const password = "password123";
    try {
      const cred = await createUserWithEmailAndPassword(auth, email, password);
      signedInUid = cred.user.uid;
    } catch {
      const cred = await signInWithEmailAndPassword(auth, email, password);
      signedInUid = cred.user.uid;
    }
  });

  beforeEach(async () => {
    await testEnv.clearFirestore();
  });

  afterAll(async () => {
    await testEnv.cleanup();
  });

  it("creates a draft team via createUserTeam and reads it back via getUserTeam", async () => {
    const teamId = await createUserTeam(
      signedInUid,
      buildTeamInput("Emulator Draft Team")
    );
    expect(teamId).toBeTruthy();

    const created = await getUserTeam(signedInUid, teamId);
    expect(created).not.toBeNull();
    expect(created?.name).toBe("Emulator Draft Team");
    expect(created?.status).toBe("draft");
    expect(created?.isPublic).toBe(false);
  });

  it("queries only public approved teams and paginates with real cursors", async () => {
    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();

      const approvedFixtures = [
        { userId: "user-a", teamId: "team-01", name: "Approved 1" },
        { userId: "user-a", teamId: "team-02", name: "Approved 2" },
        { userId: "user-b", teamId: "team-03", name: "Approved 3" },
        { userId: "user-b", teamId: "team-04", name: "Approved 4" },
        { userId: "user-c", teamId: "team-05", name: "Approved 5" },
      ];

      for (const fixture of approvedFixtures) {
        await db
          .collection("users")
          .doc(fixture.userId)
          .collection("elite_four_teams")
          .doc(fixture.teamId)
          .set({
            ...buildTeamInput(fixture.name),
            status: "approved",
            isPublic: true,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
      }

      // Non-public or non-approved teams that must be excluded
      await db
        .collection("users")
        .doc("user-a")
        .collection("elite_four_teams")
        .doc("team-draft")
        .set({
          ...buildTeamInput("Hidden Draft"),
          status: "draft",
          isPublic: false,
        });

      await db
        .collection("users")
        .doc("user-b")
        .collection("elite_four_teams")
        .doc("team-approved-private")
        .set({
          ...buildTeamInput("Approved Private"),
          status: "approved",
          isPublic: false,
        });
    });

    const page1 = await getPublicApprovedTeams({ limit: 2 });
    expect(page1.teams).toHaveLength(2);
    expect(page1.nextPageToken).not.toBeNull();
    if (!page1.nextPageToken) {
      throw new Error("Expected nextPageToken on page 1");
    }

    const page2 = await getPublicApprovedTeams({
      limit: 2,
      startAfter: page1.nextPageToken,
    });
    expect(page2.teams).toHaveLength(2);
    expect(page2.nextPageToken).not.toBeNull();
    if (!page2.nextPageToken) {
      throw new Error("Expected nextPageToken on page 2");
    }

    const page3 = await getPublicApprovedTeams({
      limit: 2,
      startAfter: page2.nextPageToken,
    });
    expect(page3.teams).toHaveLength(1);
    expect(page3.nextPageToken).toBeNull();

    const allFetchedIds = [...page1.teams, ...page2.teams, ...page3.teams].map(
      (t) => `${t.userId}/${t.id}`
    );

    expect(new Set(allFetchedIds).size).toBe(5);
    expect(allFetchedIds).toEqual(
      expect.arrayContaining([
        "user-a/team-01",
        "user-a/team-02",
        "user-b/team-03",
        "user-b/team-04",
        "user-c/team-05",
      ])
    );
  });

  it("queries teams by status with getTeamsByStatus using cursor pagination and collectionGroup index", async () => {
    // Sign in as an admin user in Auth Emulator so collectionGroup status queries are authorized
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

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();

      const pendingFixtures = [
        { userId: "user-a", teamId: "pend-01", name: "Pending 1" },
        { userId: "user-a", teamId: "pend-02", name: "Pending 2" },
        { userId: "user-b", teamId: "pend-03", name: "Pending 3" },
        { userId: "user-c", teamId: "pend-04", name: "Pending 4" },
        { userId: "user-c", teamId: "pend-05", name: "Pending 5" },
      ];

      for (const fixture of pendingFixtures) {
        await db
          .collection("users")
          .doc(fixture.userId)
          .collection("elite_four_teams")
          .doc(fixture.teamId)
          .set({
            ...buildTeamInput(fixture.name),
            status: "pending",
            isPublic: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          });
      }

      // Non-pending teams that must be excluded
      await db
        .collection("users")
        .doc("user-a")
        .collection("elite_four_teams")
        .doc("draft-01")
        .set({
          ...buildTeamInput("Excluded Draft"),
          status: "draft",
          isPublic: false,
        });

      await db
        .collection("users")
        .doc("user-b")
        .collection("elite_four_teams")
        .doc("approved-01")
        .set({
          ...buildTeamInput("Excluded Approved"),
          status: "approved",
          isPublic: true,
        });
    });

    const page1 = await getTeamsByStatus("pending", { limit: 2 });
    expect(page1.teams).toHaveLength(2);
    expect(page1.nextPageToken).not.toBeNull();
    if (!page1.nextPageToken) {
      throw new Error("Expected nextPageToken on page 1");
    }

    const page2 = await getTeamsByStatus("pending", {
      limit: 2,
      startAfter: page1.nextPageToken,
    });
    expect(page2.teams).toHaveLength(2);
    expect(page2.nextPageToken).not.toBeNull();
    if (!page2.nextPageToken) {
      throw new Error("Expected nextPageToken on page 2");
    }

    const page3 = await getTeamsByStatus("pending", {
      limit: 2,
      startAfter: page2.nextPageToken,
    });
    expect(page3.teams).toHaveLength(1);
    expect(page3.nextPageToken).toBeNull();

    const allFetchedIds = [...page1.teams, ...page2.teams, ...page3.teams].map(
      (t) => `${t.userId}/${t.id}`
    );

    expect(new Set(allFetchedIds).size).toBe(5);
    expect(allFetchedIds).toEqual(
      expect.arrayContaining([
        "user-a/pend-01",
        "user-a/pend-02",
        "user-b/pend-03",
        "user-c/pend-04",
        "user-c/pend-05",
      ])
    );
  });

  it("supports user team update/delete, filters invalid user teams, and updates team status", async () => {
    await signInWithEmailAndPassword(
      auth,
      "emulator-trainer@example.com",
      "password123"
    );
    const teamId = await createUserTeam(
      signedInUid,
      buildTeamInput("Mutable Team")
    );
    await updateUserTeam(signedInUid, teamId, { name: "Updated Team" });
    const updated = await getUserTeam(signedInUid, teamId);
    expect(updated?.name).toBe("Updated Team");

    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context
        .firestore()
        .collection("users")
        .doc(signedInUid)
        .collection("elite_four_teams")
        .doc("invalid-team")
        .set({ name: 123 });
    });

    const userTeams = await getUserTeams(signedInUid);
    expect(userTeams.map((t) => t.id)).toEqual([teamId]);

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

    await updateTeamStatus(signedInUid, teamId, "approved");
    const approved = await getUserTeam(signedInUid, teamId);
    expect(approved?.status).toBe("approved");
    expect(approved?.isPublic).toBe(true);

    await updateTeamStatus(signedInUid, teamId, "rejected");
    const rejected = await getUserTeam(signedInUid, teamId);
    expect(rejected?.status).toBe("rejected");
    expect(rejected?.isPublic).toBe(false);

    await signInWithEmailAndPassword(
      auth,
      "emulator-trainer@example.com",
      "password123"
    );
    await deleteUserTeam(signedInUid, teamId);
    expect(await getUserTeam(signedInUid, teamId)).toBeNull();
  });

  it("preserves nextPageToken when an invalid document is discarded by Zod in getTeamsByStatus", async () => {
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

    await testEnv.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      const baseRef = db
        .collection("users")
        .doc("user-zod")
        .collection("elite_four_teams");

      await baseRef.doc("t-1").set({
        ...buildTeamInput("Valid 1"),
        status: "pending",
        isPublic: false,
      });
      await baseRef.doc("t-2").set({
        name: 123,
        status: "pending",
        isPublic: false,
      });
      await baseRef.doc("t-3").set({
        ...buildTeamInput("Valid 3"),
        status: "pending",
        isPublic: false,
      });
    });

    const page1 = await getTeamsByStatus("pending", { limit: 2 });
    expect(page1.teams.map((t) => t.id)).toEqual(["t-1"]);
    expect(page1.nextPageToken).toEqual({
      userId: "user-zod",
      teamId: "t-2",
    });

    if (!page1.nextPageToken) {
      throw new Error("Expected nextPageToken");
    }

    const page2 = await getTeamsByStatus("pending", {
      limit: 2,
      startAfter: page1.nextPageToken,
    });
    expect(page2.teams.map((t) => t.id)).toEqual(["t-3"]);
    expect(page2.nextPageToken).toBeNull();
  });
});
