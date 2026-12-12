import fs from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { standardPokemonList } from "../src/constants/standardPokemonList";
import { FEATURE_CONFIG } from "../src/utils/featureConfig";
import { validateGameDataRecords } from "./validateGameData";

const rootDir = path.resolve(import.meta.dirname, "..");

describe("validateGameDataRecords", () => {
  it("restituisce 0 errori con i dati attuali del repository", () => {
    const errors = validateGameDataRecords();
    expect(errors).toEqual([]);
  });

  it("rileva errore se checkFileExists restituisce false per una risorsa immagine", () => {
    const errors = validateGameDataRecords({
      checkFileExists: () => false,
    });
    expect(errors.length).toBeGreaterThan(0);
    expect(
      errors.some((err) =>
        err.message.includes(
          "Trainer image file does not exist in public/trainers/"
        )
      )
    ).toBe(true);
  });

  it("rileva errore se una feature ha link non valido (es. privo di '/' iniziale)", () => {
    const invalidFeatureConfig = {
      ...FEATURE_CONFIG,
      pokedex: {
        ...FEATURE_CONFIG.pokedex,
        link: "pokedex", // Mancanza dello slash iniziale
      },
    };

    const errors = validateGameDataRecords({
      featureConfig: invalidFeatureConfig,
    });

    expect(
      errors.some(
        (err) =>
          err.source === "FEATURE_CONFIG[pokedex]" &&
          err.message.includes("Field 'link' must start with '/'")
      )
    ).toBe(true);
  });

  it("rileva errore se una feature ha color non conforme a formato esadecimale valido", () => {
    const invalidFeatureConfig = {
      ...FEATURE_CONFIG,
      breeding: {
        ...FEATURE_CONFIG.breeding,
        color: "invalid-color",
      },
    };

    const errors = validateGameDataRecords({
      featureConfig: invalidFeatureConfig,
    });

    expect(
      errors.some(
        (err) =>
          err.source === "FEATURE_CONFIG[breeding]" &&
          err.message.includes(
            "Field 'color' must be a valid 6-character hex string"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se una Poké Ball ha moltiplicatore non valido (< 1 o NaN)", () => {
    const invalidBallTypes = [
      { name: "Broken Ball", multiplier: 0.5 },
      { name: "NaN Ball", multiplier: Number.NaN },
    ];

    const errors = validateGameDataRecords({
      ballTypes: invalidBallTypes,
    });

    expect(
      errors.some(
        (err) =>
          err.source === "BALL_TYPES[Broken Ball]" &&
          err.message.includes("Field 'multiplier' must be a number >= 1")
      )
    ).toBe(true);

    expect(
      errors.some(
        (err) =>
          err.source === "BALL_TYPES[NaN Ball]" &&
          err.message.includes("Field 'multiplier' must be a number >= 1")
      )
    ).toBe(true);
  });

  it("rileva errore se un dataset JSON statico contiene un record non valido secondo Zod", () => {
    const errors = validateGameDataRecords({
      readJsonFile: (relPath) => {
        if (relPath === "src/data/bossFights.json") {
          return [{ name: "Broken Boss" }];
        }
        return JSON.parse(
          fs.readFileSync(path.join(rootDir, relPath), "utf8")
        ) as unknown;
      },
    });

    expect(
      errors.some(
        (err) =>
          err.source === "src/data/bossFights.json" &&
          err.message.includes("Schema validation failed")
      )
    ).toBe(true);
  });

  it("rileva errore se manca il file di dettaglio public/data/pokemon/<id>.json", () => {
    const errors = validateGameDataRecords({
      checkPokemonFileExists: (id) => id !== 1,
    });

    expect(
      errors.some(
        (err) =>
          err.source === "public/data/pokedex-summary.json" &&
          err.message.includes(
            "Missing Pokemon detail file: public/data/pokemon/1.json"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se standardPokemonList contiene un nome assente in pokedex-summary.json", () => {
    const errors = validateGameDataRecords({
      pokemonList: [...standardPokemonList, "MissingnoTest"],
    });

    expect(
      errors.some(
        (err) =>
          err.source === "standardPokemonList" &&
          err.message.includes(
            "Pokemon 'MissingnoTest' in standardPokemonList is missing from public/data/pokedex-summary.json"
          )
      )
    ).toBe(true);
  });

  it("rileva errore di parità posizionale se standardPokemonList[i] non corrisponde a id === i + 1 in pokedex-summary.json", () => {
    const swappedList: string[] = [...standardPokemonList];
    const first = swappedList[0] ?? "";
    const second = swappedList[1] ?? "";
    swappedList[0] = second;
    swappedList[1] = first;

    const errors = validateGameDataRecords({
      pokemonList: swappedList,
    });

    expect(
      errors.some(
        (err) =>
          err.source === "standardPokemonList" &&
          err.message.includes(
            `Positional parity mismatch at index 0 ('${second}'): expected id 1, found 2`
          )
      )
    ).toBe(true);
  });

  it("rileva errore se eliteFourTeams.json contiene un Pokémon inesistente", () => {
    const errors = validateGameDataRecords({
      readJsonFile: (relPath) => {
        const data = JSON.parse(
          fs.readFileSync(path.join(rootDir, relPath), "utf8")
        ) as unknown;
        if (
          relPath === "public/data/eliteFourTeams.json" &&
          Array.isArray(data)
        ) {
          return [
            {
              ...data[0],
              members: [
                {
                  name: "FakeMonXYZ",
                  item: "Leftovers",
                  ability: "Pressure",
                  nature: "Bold",
                  evs: "252 HP",
                  ivs: "6x31",
                  moves: ["Protect"],
                },
              ],
            },
          ];
        }
        return data;
      },
    });

    expect(
      errors.some(
        (err) =>
          err.source.startsWith("public/data/eliteFourTeams.json[") &&
          err.message.includes(
            "Pokemon 'FakeMonXYZ' in members is missing from pokedex-summary.json and pokemonImageHelper"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se eliteFourTeams.json contiene una mossa inesistente", () => {
    const errors = validateGameDataRecords({
      readJsonFile: (relPath) => {
        const data = JSON.parse(
          fs.readFileSync(path.join(rootDir, relPath), "utf8")
        ) as unknown;
        if (
          relPath === "public/data/eliteFourTeams.json" &&
          Array.isArray(data)
        ) {
          return [
            {
              ...data[0],
              members: [
                {
                  name: "Pikachu",
                  item: "Light Ball",
                  ability: "Static",
                  nature: "Timid",
                  evs: "252 Spe",
                  ivs: "6x31",
                  moves: ["FakeMoveXYZ"],
                },
              ],
            },
          ];
        }
        return data;
      },
    });

    expect(
      errors.some(
        (err) =>
          err.source.startsWith("public/data/eliteFourTeams.json[") &&
          err.message.includes(
            "Move 'FakeMoveXYZ' for member 'Pikachu' is missing from public/data/moves.json"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se raids.json contiene un Pokémon inesistente", () => {
    const errors = validateGameDataRecords({
      readJsonFile: (relPath) => {
        const data = JSON.parse(
          fs.readFileSync(path.join(rootDir, relPath), "utf8")
        ) as unknown;
        if (relPath === "src/data/raids.json" && Array.isArray(data)) {
          return [
            {
              ...data[0],
              name: "FakeRaidMonXYZ",
            },
          ];
        }
        return data;
      },
    });

    expect(
      errors.some(
        (err) =>
          err.source === "src/data/raids.json[FakeRaidMonXYZ]" &&
          err.message.includes(
            "Raid Pokemon 'FakeRaidMonXYZ' is missing from pokedex-summary.json and pokemonImageHelper"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se manca il file sprite locale per pokedex-summary.json, pickupPokemonBuilds o variantIds", () => {
    const errors = validateGameDataRecords({
      checkSpriteFileExists: (relPath) =>
        relPath !== "public/sprites/pokemon/1.svg" &&
        relPath !== "public/sprites/pokemon/10001.svg",
    });

    expect(
      errors.some(
        (err) =>
          err.source === "public/data/pokedex-summary.json" &&
          err.message.includes(
            "Missing sprite file 'public/sprites/pokemon/1.svg' for 'Bulbasaur'"
          )
      )
    ).toBe(true);

    expect(
      errors.some(
        (err) =>
          err.source === "variantIds[Deoxys (Attack)]" &&
          err.message.includes(
            "Missing sprite file 'public/sprites/pokemon/10001.svg' for variant 'Deoxys (Attack)'"
          )
      )
    ).toBe(true);
  });

  it("rileva errore se manca il file sprite locale per un item referenziato in team o guide", () => {
    const errors = validateGameDataRecords({
      checkSpriteFileExists: (relPath) =>
        relPath !== "public/sprites/items/Choice_Specs.png",
    });

    expect(
      errors.some((err) =>
        err.message.includes(
          "Missing item sprite file 'public/sprites/items/Choice_Specs.png' for 'Choice Specs'"
        )
      )
    ).toBe(true);
  });
});
