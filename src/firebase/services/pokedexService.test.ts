import * as firestore from "firebase/firestore/lite";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  type Mock,
  vi,
} from "vitest";

import {
  createMockDocumentSnapshot,
  createMockPokemon,
} from "@/test/factories";
import { setMockDocs } from "@/test/setup";

import {
  deletePokedexEntry,
  getPokedexData,
  getPokedexSummary,
  getPokemonById,
  savePokedexEntry,
  updatePokedexData,
  updatePokedexEntry,
  updatePokedexSummary,
} from "./pokedexService";

vi.mock("./common", async (importOriginal) => {
  const actual = await importOriginal<typeof import("./common")>();
  return {
    ...actual,
    POKEDEX_COLLECTION: "pokedex",
    getPokemonDocId: (id: string | number) => id.toString(),
  };
});

describe("pokedexService", () => {
  const validPokemonDoc = createMockPokemon({
    id: 1,
    dexId: 1,
    name: "Bulbasaur",
    types: ["Grass", "Poison"],
    baseStats: { hp: 45, atk: 49, def: 49, spa: 65, spd: 65, spe: 45 },
    abilities: { main: ["Overgrow"], hidden: "Chlorophyll" },
  });

  const invalidPokemonDoc = {
    id: "invalid-1",
    name: 12345,
    types: "NotAnArray",
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.spyOn(console, "warn").mockImplementation(() => {
      /* Suppress expected warning logs */
    });
  });

  afterEach(() => {
    setMockDocs([]);
    vi.restoreAllMocks();
  });

  describe("getPokedexData", () => {
    it("returns valid pokemon and ignores internal/invalid docs", async () => {
      setMockDocs([
        validPokemonDoc,
        invalidPokemonDoc,
        { id: "_internal_doc", name: "Hidden" },
      ]);

      const result = await getPokedexData();
      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Bulbasaur");
      expect(console.warn).toHaveBeenCalled();
    });

    it("returns empty array if no docs exist", async () => {
      setMockDocs([]);
      const result = await getPokedexData();
      expect(result).toEqual([]);
    });
  });

  describe("getPokedexSummary", () => {
    it("returns parsed summary list if summary doc exists", async () => {
      setMockDocs([
        {
          id: "_summary",
          pokemonList: [validPokemonDoc, invalidPokemonDoc],
        },
      ]);

      const result = await getPokedexSummary();
      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Bulbasaur");
      expect(console.warn).toHaveBeenCalled();
    });

    it("generates summary in-memory without saving if summary doc does not exist", async () => {
      setMockDocs([validPokemonDoc]);

      vi.mocked(firestore.getDoc).mockResolvedValueOnce(
        createMockDocumentSnapshot("_summary", null)
      );

      const result = await getPokedexSummary();
      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Bulbasaur");
      expect(firestore.setDoc).not.toHaveBeenCalled();
    });

    it("falls back to full data if summary exists but pokemonList is not an array", async () => {
      setMockDocs([
        { id: "_summary", pokemonList: "not-an-array" },
        validPokemonDoc,
      ]);

      const result = await getPokedexSummary();
      expect(result.length).toBe(1);
      expect(result[0]?.name).toBe("Bulbasaur");
    });
  });

  describe("getPokemonById", () => {
    it("returns parsed pokemon if doc exists and is valid", async () => {
      setMockDocs([validPokemonDoc]);
      const result = await getPokemonById(1);
      expect(result).toBeDefined();
      expect(result?.name).toBe("Bulbasaur");
    });

    it("returns null if doc exists but is invalid", async () => {
      setMockDocs([invalidPokemonDoc]);
      const result = await getPokemonById("invalid-1");
      expect(result).toBeNull();
      expect(console.warn).toHaveBeenCalled();
    });

    it("returns null if doc does not exist", async () => {
      setMockDocs([]);
      const result = await getPokemonById(999);
      expect(result).toBeNull();
    });
  });

  describe("Write Operations", () => {
    it("savePokedexEntry calls setDoc", async () => {
      await savePokedexEntry(validPokemonDoc);
      expect(firestore.setDoc).toHaveBeenCalled();
    });

    it("savePokedexEntry throws if id is invalid", async () => {
      const pokemonNoId = { ...validPokemonDoc, id: 0 };
      await expect(savePokedexEntry(pokemonNoId)).rejects.toThrow(
        "Valid numeric Pokemon ID is required"
      );
    });

    it("updatePokedexEntry calls updateDoc", async () => {
      await updatePokedexEntry(1, { name: "Venusaur" });
      expect(firestore.updateDoc).toHaveBeenCalled();
    });

    it("deletePokedexEntry calls deleteDoc", async () => {
      await deletePokedexEntry(1);
      expect(firestore.deleteDoc).toHaveBeenCalled();
    });

    it("updatePokedexData skips pokemon without valid id", async () => {
      const pokemonNoId = { ...validPokemonDoc, id: 0 };
      await updatePokedexData([pokemonNoId, validPokemonDoc]);

      const mockBatch = (
        firestore.writeBatch as unknown as {
          mock: { results: { value: { set: Mock } }[] };
        }
      ).mock.results[0]?.value;

      if (mockBatch) {
        expect(mockBatch.set).toHaveBeenCalledTimes(1);
      }
    });

    it("savePokedexEntry uses provided id", async () => {
      await savePokedexEntry(validPokemonDoc);
      expect(firestore.doc).toHaveBeenCalledWith(
        expect.anything(),
        "pokedex",
        "1"
      );
    });

    it("savePokedexEntry throws if name is missing", async () => {
      const noName = { ...validPokemonDoc, name: "" };
      await expect(savePokedexEntry(noName)).rejects.toThrow(
        "Pokemon name is required"
      );
    });

    it("updatePokedexSummary calls setDoc with summary document", async () => {
      await updatePokedexSummary([validPokemonDoc]);
      expect(firestore.setDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          pokemonList: expect.any(Array),
        })
      );
    });
  });
});
