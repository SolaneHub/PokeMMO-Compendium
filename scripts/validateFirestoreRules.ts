import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const STATIC_COLLECTIONS = [
  "pokedex",
  "raids",
  "super_trainers",
  "pickup",
  "boss_fights",
  "trainer_rerun",
  "moves",
];

export function checkFirestoreRulesContent(
  rulesContent: string,
  expectedCollections: string[]
): string[] {
  const errors: string[] = [];
  const addError = (msg: string) => errors.push(msg);

  // 1. Validazione Header e Sintassi di base
  if (!rulesContent.includes("rules_version = '2';")) {
    addError("Manca l'header obbligatorio: rules_version = '2';");
  }
  if (!rulesContent.includes("service cloud.firestore")) {
    addError("Manca la dichiarazione: service cloud.firestore");
  }

  // 2. Bilanciamento parentesi graffe
  const openBraces = (rulesContent.match(/\{/g) || []).length;
  const closeBraces = (rulesContent.match(/\}/g) || []).length;
  if (openBraces !== closeBraces) {
    addError(
      `Parentesi graffe sbilanciate: aperte ${openBraces}, chiuse ${closeBraces}`
    );
  }

  // 3. Estrazione dinamica delle collezioni
  if (expectedCollections.length === 0) {
    addError(
      "Nessuna collezione trovata analizzando src/firebase/services/common.ts"
    );
  }

  // 4. Verifica copertura collezioni nelle regole
  for (const col of expectedCollections) {
    const colRegex = new RegExp(`match\\s+.*\\b${col}\\b`);
    if (!colRegex.test(rulesContent)) {
      addError(
        `Collezione '${col}' non coperta da alcuna regola match in firestore.rules`
      );
    }
  }

  // 5. Verifica assenza scritture pubbliche non protette
  const openWriteRegex =
    /allow\s+(write|create|update|delete)\s*:\s*if\s+true\s*;/;
  if (openWriteRegex.test(rulesContent)) {
    addError(
      "Trovata regola con scrittura pubblica incondizionata (allow write/create/update/delete: if true;)"
    );
  }

  // 6. Verifica protezione in scrittura delle collezioni di gioco statiche
  for (const col of STATIC_COLLECTIONS) {
    const staticBlockRegex = new RegExp(
      `match\\s+\\/${col}\\/\\{document=\\*\\*\\}\\s*\\{([\\s\\S]*?)\\}`
    );
    const staticMatch = rulesContent.match(staticBlockRegex);
    if (!staticMatch?.[1]) {
      addError(`Blocco match /${col}/{document=**} non trovato`);
    } else if (!staticMatch[1].includes("allow write: if isAdmin();")) {
      addError(
        `Collezione statica '${col}' non protetta in scrittura con 'allow write: if isAdmin();'`
      );
    }
  }

  return errors;
}

interface FirestoreIndexField {
  fieldPath?: string;
  order?: string;
}

interface FirestoreIndexEntry {
  collectionGroup?: string;
  queryScope?: string;
  fields?: FirestoreIndexField[];
}

interface FirestoreFieldOverride {
  collectionGroup?: string;
  fieldPath?: string;
  indexes?: unknown[];
}

interface FirestoreIndexesConfig {
  indexes?: FirestoreIndexEntry[];
  fieldOverrides?: FirestoreFieldOverride[];
}

function hasCollectionGroupIndex(
  indexes: FirestoreIndexEntry[],
  collectionGroup: string,
  expectedFields: string[]
): boolean {
  return indexes.some((entry) => {
    if (
      entry.collectionGroup !== collectionGroup ||
      entry.queryScope !== "COLLECTION_GROUP" ||
      !Array.isArray(entry.fields)
    ) {
      return false;
    }
    const fieldPaths = entry.fields.map((f) => f.fieldPath);
    return (
      fieldPaths.length === expectedFields.length &&
      expectedFields.every((f, idx) => fieldPaths[idx] === f)
    );
  });
}

export function checkFirestoreIndexes(indexesJson: string): string[] {
  const errors: string[] = [];
  let parsed: FirestoreIndexesConfig;

  try {
    parsed = JSON.parse(indexesJson) as FirestoreIndexesConfig;
  } catch {
    return ["firestore/firestore.indexes.json non è un JSON valido"];
  }

  const indexes = Array.isArray(parsed.indexes) ? parsed.indexes : [];
  const fieldOverrides = Array.isArray(parsed.fieldOverrides)
    ? parsed.fieldOverrides
    : [];

  if (
    !hasCollectionGroupIndex(indexes, "elite_four_teams", [
      "status",
      "isPublic",
    ])
  ) {
    errors.push(
      "Manca l'indice COLLECTION_GROUP su elite_four_teams per ['status', 'isPublic']"
    );
  }

  if (
    !hasCollectionGroupIndex(indexes, "elite_four_teams", [
      "status",
      "isPublic",
      "__name__",
    ])
  ) {
    errors.push(
      "Manca l'indice COLLECTION_GROUP su elite_four_teams per ['status', 'isPublic', '__name__']"
    );
  }

  const hasStatusOverride = fieldOverrides.some(
    (override) =>
      override.collectionGroup === "elite_four_teams" &&
      override.fieldPath === "status" &&
      Array.isArray(override.indexes) &&
      override.indexes.length > 0
  );

  if (!hasStatusOverride) {
    errors.push(
      "Manca fieldOverrides su elite_four_teams.status in firestore.indexes.json"
    );
  }

  return errors;
}

if (process.argv[1]?.endsWith("validateFirestoreRules.ts")) {
  console.log("🔒 Avvio validazione regole e indici Firestore...\n");

  const rulesPath = path.join(rootDir, "firestore", "firestore.rules");
  if (!fs.existsSync(rulesPath)) {
    console.error("❌ File firestore/firestore.rules non trovato!");
    process.exit(1);
  }

  const indexesPath = path.join(rootDir, "firestore", "firestore.indexes.json");
  if (!fs.existsSync(indexesPath)) {
    console.error("❌ File firestore/firestore.indexes.json non trovato!");
    process.exit(1);
  }

  const rulesContent = fs.readFileSync(rulesPath, "utf-8");
  const indexesContent = fs.readFileSync(indexesPath, "utf-8");

  // Estrazione dinamica delle collezioni da common.ts
  const commonPath = path.join(
    rootDir,
    "src",
    "firebase",
    "services",
    "common.ts"
  );
  const commonContent = fs.readFileSync(commonPath, "utf-8");
  const collectionRegex = /export const [A-Z0-9_]+_COLLECTION = "([^"]+)";/g;
  const expectedCollections: string[] = [];
  for (const match of commonContent.matchAll(collectionRegex)) {
    if (match[1]) {
      expectedCollections.push(match[1]);
    }
  }

  console.log(
    `➡️ Verifica copertura di ${expectedCollections.length} collezioni e indici Firestore...`
  );

  const errors = [
    ...checkFirestoreRulesContent(rulesContent, expectedCollections),
    ...checkFirestoreIndexes(indexesContent),
  ];

  // Report Finale
  console.log("========================================");
  console.log("📊 REPORT SICUREZZA FIRESTORE RULES");
  console.log("========================================");

  if (errors.length > 0) {
    console.error(
      `❌ Trovati ${errors.length} errori nelle regole/indici Firestore:`
    );
    for (const err of errors) {
      console.error(`  - ${err}`);
    }
    console.error("\n❌ Validazione regole FALLITA.");
    process.exit(1);
  } else {
    console.log(
      `✅ Header, sintassi, ${expectedCollections.length} collezioni e indici verificati.`
    );
    console.log("✨ Regole e indici Firestore conformi.\n");
    process.exit(0);
  }
}
