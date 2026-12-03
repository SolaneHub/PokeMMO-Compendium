import { createMockDocumentSnapshot } from "@tests/harness/factories";
import { setMockDocs } from "@tests/harness/setup";
import * as firestore from "firebase/firestore/lite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Move } from "@/types/pokemon";

import {
  deleteMove,
  getMoves,
  replaceAllMoves,
  saveMove,
} from "./movesService";

vi.mock("./common", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./common")>();
  return {
    ...actual,
    MOVES_COLLECTION: "moves",
  };
});

describe("movesService", () => {
  const mockMove: Move = {
    id: 33,
    name: "Tackle",
    type: "Normal",
    category: "Physical",
    power: 40,
    accuracy: 100,
    pp: 35,
    priority: 0,
    targetType: 0,
    trueDamage: false,
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {
      // Suppress expected warnings
    });
  });

  afterEach(() => {
    setMockDocs([]);
    vi.restoreAllMocks();
  });

  describe("getMoves", () => {
    it("reads from _summary document when present", async () => {
      setMockDocs([
        {
          id: "_summary",
          moves: [mockMove, { id: "bad", name: 123 }],
        },
      ]);

      const result = await getMoves();

      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Tackle");
      expect(console.warn).toHaveBeenCalled();
    });

    it("falls back to collection query when _summary does not exist", async () => {
      setMockDocs([mockMove]);
      vi.mocked(firestore.getDoc).mockResolvedValueOnce(
        createMockDocumentSnapshot("_summary", null)
      );

      const result = await getMoves();

      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Tackle");
    });

    it("filters out invalid moves in collection fallback and warns", async () => {
      setMockDocs([mockMove, { id: "invalid", name: 123 }]);
      vi.mocked(firestore.getDoc).mockResolvedValueOnce(
        createMockDocumentSnapshot("_summary", null)
      );

      const result = await getMoves();

      expect(result.length).toBe(1);
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe("saveMove", () => {
    it("calls setDoc with correct parameters", async () => {
      await saveMove(mockMove);

      expect(firestore.setDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          id: 33,
          name: "Tackle",
          power: 40,
        })
      );
    });

    it("throws error if move name is missing", async () => {
      const invalidMove = { ...mockMove, name: "" };
      await expect(saveMove(invalidMove)).rejects.toThrow(
        "Move name is required"
      );
    });

    it("throws error if move id is invalid", async () => {
      const invalidMove = { ...mockMove, id: 0 };
      await expect(saveMove(invalidMove)).rejects.toThrow(
        "Valid numeric Move ID is required"
      );
    });
  });

  describe("deleteMove", () => {
    it("calls deleteDoc with correct parameters", async () => {
      await deleteMove(33);

      expect(firestore.deleteDoc).toHaveBeenCalled();
    });
  });

  describe("replaceAllMoves", () => {
    it("writes moves in batch and updates _summary", async () => {
      setMockDocs([{ id: "999", name: "OldMove" }]);

      const count = await replaceAllMoves([mockMove]);

      expect(count).toBe(1);
      expect(firestore.writeBatch).toHaveBeenCalled();
      expect(firestore.setDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          moves: [mockMove],
        })
      );
    });

    it("returns 0 for empty list", async () => {
      const count = await replaceAllMoves([]);
      expect(count).toBe(0);
      expect(firestore.writeBatch).not.toHaveBeenCalled();
    });

    it("rejects malformed payload without committing batch", async () => {
      const invalidMove = { id: "not-a-number" } as unknown as Parameters<
        typeof replaceAllMoves
      >[0][number];
      await expect(replaceAllMoves([mockMove, invalidMove])).rejects.toThrow();

      expect(firestore.writeBatch).not.toHaveBeenCalled();
    });
  });
});
