import { createMockQuerySnapshot } from "@tests/harness/factories";
import { setMockDocs } from "@tests/harness/setup";
import * as firestore from "firebase/firestore/lite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TeamStatus } from "@/types/teams";

import {
  createUserTeam,
  deleteUserTeam,
  getAllApprovedTeams,
  getAllPendingTeams,
  getAllUserTeams,
  getPublicApprovedTeams,
  getTeamsByStatus,
  getUserTeam,
  getUserTeams,
  updateTeamStatus,
  updateUserTeam,
} from "./teamsService";

describe("teamsService", () => {
  const userId = "user123";
  const teamId = "team456";
  const mockTeam = {
    id: teamId,
    name: "Test Team",
    region: "Kanto",
    members: [],
    status: "draft" as TeamStatus,
    isPublic: false,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {
      // Mock console.warn
    });
  });

  afterEach(() => {
    setMockDocs([]);
    vi.restoreAllMocks();
  });

  describe("createUserTeam", () => {
    it("successfully creates a team and returns the ID", async () => {
      const mockDocRef = { id: "new-team-id" } as firestore.DocumentReference;
      vi.mocked(firestore.addDoc).mockResolvedValueOnce(mockDocRef);

      const result = await createUserTeam(userId, {
        name: "New Team",
        region: "Kanto",
        members: [],
      });

      expect(result).toBe("new-team-id");
      expect(firestore.addDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          name: "New Team",
          region: "Kanto",
          members: [],
          status: "draft",
          isPublic: false,
        })
      );
    });
  });

  describe("getUserTeams", () => {
    it("returns an array of teams for a user", async () => {
      setMockDocs([mockTeam]);

      const result = await getUserTeams(userId);

      expect(result.length).toBe(1);
      const team = result[0];
      if (!team) throw new Error("Team not found");
      expect(team.id).toBe(teamId);
      expect(team.name).toBe("Test Team");
    });

    it("filters out invalid teams and warns", async () => {
      setMockDocs([mockTeam, { id: "invalid", name: 123 }]); // Invalid name type

      const result = await getUserTeams(userId);

      expect(result.length).toBe(1);
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe("getUserTeam", () => {
    it("returns parsed team if document exists and is valid", async () => {
      setMockDocs([mockTeam]);
      const result = await getUserTeam(userId, teamId);
      expect(result).not.toBeNull();
      expect(result?.id).toBe(teamId);
      expect(result?.name).toBe("Test Team");
    });

    it("returns null if document does not exist", async () => {
      setMockDocs([]);
      const result = await getUserTeam(userId, "nonexistent");
      expect(result).toBeNull();
    });
  });

  describe("updateUserTeam", () => {
    it("calls updateDoc with correct parameters", async () => {
      await updateUserTeam(userId, teamId, { name: "Updated Name" });

      expect(firestore.updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          name: "Updated Name",
          updatedAt: expect.any(Date),
        })
      );
    });
  });

  describe("deleteUserTeam", () => {
    it("calls deleteDoc with correct parameters", async () => {
      await deleteUserTeam(userId, teamId);

      expect(firestore.deleteDoc).toHaveBeenCalled();
    });
  });

  describe("getTeamsByStatus", () => {
    it("returns teams with specific status", async () => {
      setMockDocs([mockTeam]);
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([{ id: teamId, data: mockTeam, userId }])
      );

      const result = await getTeamsByStatus("draft");

      expect(result.teams.length).toBe(1);
      const team = result.teams[0];
      if (!team) throw new Error("Team not found");
      expect(team.status).toBe("draft");
    });

    it("handles pagination", async () => {
      const manyTeams = Array.from({ length: 3 }, (_, i) => ({
        ...mockTeam,
        id: `team${i}`,
      }));

      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot(
          manyTeams.map((t) => ({ id: t.id, data: t, userId }))
        )
      );

      const result = await getTeamsByStatus("draft", { limit: 2 });

      expect(result.teams.length).toBe(2);
      expect(result.nextPageToken).toEqual({ userId, teamId: "team1" });
    });

    it("preserves nextPageToken when an invalid document is discarded by Zod", async () => {
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([
          { id: "team0", data: { ...mockTeam, id: "team0" }, userId },
          { id: "team1", data: { id: "team1", name: 123 }, userId },
          { id: "team2", data: { ...mockTeam, id: "team2" }, userId },
        ])
      );

      const result = await getTeamsByStatus("draft", { limit: 2 });

      expect(result.teams).toHaveLength(1);
      expect(result.teams[0]?.id).toBe("team0");
      expect(result.nextPageToken).toEqual({ userId, teamId: "team1" });
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe("getAllUserTeams", () => {
    it("returns all teams across all users", async () => {
      setMockDocs([mockTeam]);
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([{ id: teamId, data: mockTeam, userId }])
      );

      const result = await getAllUserTeams();

      expect(result.teams.length).toBe(1);
    });
  });

  describe("getAllPendingTeams", () => {
    it("returns teams with pending status", async () => {
      const pendingTeam = { ...mockTeam, status: "pending" as TeamStatus };
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([{ id: teamId, data: pendingTeam, userId }])
      );

      const result = await getAllPendingTeams();

      expect(result.teams.length).toBe(1);
      const team = result.teams[0];
      if (!team) throw new Error("Team not found");
      expect(team.status).toBe("pending");
    });
  });

  describe("updateTeamStatus", () => {
    it("updates status and sets isPublic to true if approved", async () => {
      await updateTeamStatus(userId, teamId, "approved");

      expect(firestore.updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          status: "approved",
          isPublic: true,
        })
      );
    });

    it("updates status and sets isPublic to false if rejected", async () => {
      await updateTeamStatus(userId, teamId, "rejected");

      expect(firestore.updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          status: "rejected",
          isPublic: false,
        })
      );
    });
  });

  describe("getPublicApprovedTeams", () => {
    it("returns only approved and public teams", async () => {
      const approvedTeam = { ...mockTeam, status: "approved", isPublic: true };
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([{ id: teamId, data: approvedTeam, userId }])
      );

      const result = await getPublicApprovedTeams();

      expect(result.teams.length).toBe(1);
      const team = result.teams[0];
      if (!team) throw new Error("Team not found");
      expect(team.status).toBe("approved");
      expect(team.isPublic).toBe(true);
    });
  });

  describe("getAllApprovedTeams", () => {
    it("calls getPublicApprovedTeams and returns the teams array", async () => {
      const approvedTeam = { ...mockTeam, status: "approved", isPublic: true };
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([{ id: teamId, data: approvedTeam, userId }])
      );

      const result = await getAllApprovedTeams();

      expect(result.length).toBe(1);
      const team = result[0];
      if (!team) throw new Error("Team not found");
      expect(team.status).toBe("approved");
    });
  });
});
