import { createMockQuerySnapshot } from "@tests/harness/factories";
import * as firestore from "firebase/firestore/lite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import {
  assertFirestoreDocSizeBudget,
  commitBatchInChunks,
  FIRESTORE_SUMMARY_BYTE_BUDGET,
  fetchQueryDocuments,
  getPokemonDocId,
} from "./common";

describe("firebase/common", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("getPokemonDocId", () => {
    it("returns stringified lowercase ID when passed a string number", () => {
      expect(getPokemonDocId("001")).toBe("001");
      expect(getPokemonDocId("25")).toBe("025");
    });

    it("returns stringified number when passed a number", () => {
      expect(getPokemonDocId(1)).toBe("001");
      expect(getPokemonDocId(150)).toBe("150");
    });

    it("returns string as is when passed a name", () => {
      expect(getPokemonDocId("Bulbasaur")).toBe("Bulbasaur");
      expect(getPokemonDocId("Mr. Mime")).toBe("Mr. Mime");
    });
  });

  describe("commitBatchInChunks", () => {
    it("does nothing when items array is empty", async () => {
      const mockOp = vi.fn();
      await commitBatchInChunks([], 400, mockOp);
      expect(firestore.writeBatch).not.toHaveBeenCalled();
      expect(mockOp).not.toHaveBeenCalled();
    });

    it("executes single batch when items count is below chunkSize", async () => {
      const mockOp = vi.fn();
      const items = Array.from({ length: 50 }, (_, i) => ({ id: `item-${i}` }));

      await commitBatchInChunks(items, 400, mockOp);

      expect(firestore.writeBatch).toHaveBeenCalledTimes(1);
      expect(mockOp).toHaveBeenCalledTimes(50);
    });

    it("chunks batch operations when items count exceeds chunkSize (>400)", async () => {
      const mockOp = vi.fn();
      // 850 items with chunk size 400 should trigger ceil(850 / 400) = 3 batches
      const items = Array.from({ length: 850 }, (_, i) => ({
        id: `item-${i}`,
      }));

      await commitBatchInChunks(items, 400, mockOp);

      expect(firestore.writeBatch).toHaveBeenCalledTimes(3);
      expect(mockOp).toHaveBeenCalledTimes(850);
    });
  });

  describe("fetchQueryDocuments", () => {
    const TestSchema = z.object({
      id: z.string(),
      title: z.string(),
      count: z.number().optional(),
    });

    it("parses and validates valid documents with safeParse", async () => {
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([
          { id: "doc-1", data: { title: "First", count: 10 } },
          { id: "doc-2", data: { title: "Second" } },
        ])
      );

      const result = await fetchQueryDocuments(
        {} as firestore.Query,
        TestSchema
      );
      expect(result).toEqual([
        { id: "doc-1", title: "First", count: 10 },
        { id: "doc-2", title: "Second" },
      ]);
    });

    it("correctly applies custom transformDoc parameter", async () => {
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([
          {
            id: "doc-custom",
            data: { title: "Custom Title" },
            userId: "user-123",
          },
        ])
      );

      const ExtendedSchema = z.object({
        id: z.string(),
        title: z.string(),
        ownerId: z.string(),
      });

      const result = await fetchQueryDocuments(
        {} as firestore.Query,
        ExtendedSchema,
        (doc: firestore.QueryDocumentSnapshot) => ({
          id: doc.id,
          ownerId: doc.ref.parent.parent?.id ?? "unknown",
          ...doc.data(),
        })
      );

      expect(result).toEqual([
        {
          id: "doc-custom",
          title: "Custom Title",
          ownerId: "user-123",
        },
      ]);
    });

    it("discards invalid documents and logs a console.warn", async () => {
      const warnSpy = vi
        .spyOn(console, "warn")
        .mockImplementation(() => undefined);
      vi.mocked(firestore.getDocs).mockResolvedValueOnce(
        createMockQuerySnapshot([
          { id: "valid-doc", data: { title: "Valid" } },
          { id: "invalid-doc", data: { invalidField: 123 } },
        ])
      );

      const result = await fetchQueryDocuments(
        {} as firestore.Query,
        TestSchema
      );

      expect(result).toEqual([{ id: "valid-doc", title: "Valid" }]);
      expect(warnSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          "[Zod Validation] Invalid document ID: invalid-doc"
        ),
        expect.anything()
      );
      warnSpy.mockRestore();
    });
  });

  describe("assertFirestoreDocSizeBudget", () => {
    it("returns serialized UTF-8 byte length when within budget", () => {
      const payload = { ok: true, text: "é" };
      const expectedBytes = new TextEncoder().encode(
        JSON.stringify(payload)
      ).byteLength;

      expect(assertFirestoreDocSizeBudget(payload, "test/doc", 100)).toBe(
        expectedBytes
      );
      expect(FIRESTORE_SUMMARY_BYTE_BUDGET).toBe(850_000);
    });

    it("throws a descriptive Error when payload exceeds maxBytes", () => {
      const payload = { data: "a".repeat(200) };

      expect(() =>
        assertFirestoreDocSizeBudget(payload, "pokedex/_summary", 100)
      ).toThrowError(
        /Firestore document "pokedex\/_summary" exceeds size budget: \d+ bytes > 100 bytes/
      );
    });
  });
});
