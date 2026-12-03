import { createMockDocumentSnapshot } from "@tests/harness/factories";
import { setMockDocs } from "@tests/harness/setup";
import * as firestore from "firebase/firestore/lite";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TrainerRerunData } from "@/types/trainerRerun";

import { getTrainerRerun, updateTrainerRerun } from "./trainerRerunService";

vi.mock("@/firebase/services/common", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/firebase/services/common")>();
  return {
    ...actual,
    TRAINER_RERUN_COLLECTION: "trainerRerun",
  };
});

describe("trainerRerunService", () => {
  const mockData: TrainerRerunData = {
    intro: {
      title: "Intro Title",
      description: ["Line 1"],
    },
    requirements: {
      title: "Requirements",
      items: ["Item 1"],
    },
    tips_tricks: {
      title: "Tips & Tricks",
      items: ["Tip 1"],
    },
    regions: [
      {
        name: "Kanto",
        routes: [
          {
            name: "Route 1",
            trainers: [{ name: "Youngster", money: 100 }],
          },
        ],
      },
    ],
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

  describe("getTrainerRerun", () => {
    it("returns trainer rerun data if document exists", async () => {
      setMockDocs([mockData]);

      const result = await getTrainerRerun();

      expect(result).toBeDefined();
      expect(result?.intro.title).toBe("Intro Title");
    });

    it("returns null if document does not exist", async () => {
      setMockDocs([]);
      vi.mocked(firestore.getDoc).mockResolvedValueOnce(
        createMockDocumentSnapshot("summary", null)
      );

      const result = await getTrainerRerun();

      expect(result).toBeNull();
    });

    it("returns null and warns if data is invalid", async () => {
      setMockDocs([{ intro: { title: 123 } }]); // Invalid title type

      const result = await getTrainerRerun();

      expect(result).toBeNull();
      expect(console.warn).toHaveBeenCalled();
    });
  });

  describe("updateTrainerRerun", () => {
    it("calls setDoc with correct parameters", async () => {
      await updateTrainerRerun(mockData);

      expect(firestore.setDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          intro: expect.objectContaining({ title: "Intro Title" }),
        })
      );
    });

    it("rejects malformed payload without calling setDoc", async () => {
      const invalidData = { intro: null } as unknown as Parameters<
        typeof updateTrainerRerun
      >[0];
      await expect(updateTrainerRerun(invalidData)).rejects.toThrow();

      expect(firestore.setDoc).not.toHaveBeenCalled();
    });
  });
});
