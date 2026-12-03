const LEGACY_MOVE_KEYS = ["move1", "move2", "move3", "move4"] as const;
const MAX_BATCH_SIZE = 400;

export interface LegacyMembersMigrationResult {
  changed: boolean;
  members: unknown[];
}

/**
 * Pure, idempotent transformation that migrates legacy `move1..move4` fields on
 * team members into `moves: string[]` and strips the legacy keys.
 */
export function migrateLegacyTeamMembers(
  rawMembers: unknown
): LegacyMembersMigrationResult {
  if (!Array.isArray(rawMembers)) {
    return { changed: false, members: [] };
  }

  let changed = false;

  const migratedMembers = rawMembers.map((member) => {
    if (
      typeof member !== "object" ||
      member === null ||
      Array.isArray(member)
    ) {
      return member;
    }

    const record = member as Record<string, unknown>;
    const hasLegacyKeys = LEGACY_MOVE_KEYS.some((key) => key in record);
    if (!hasLegacyKeys) {
      return member;
    }

    changed = true;

    const {
      move1: _move1,
      move2: _move2,
      move3: _move3,
      move4: _move4,
      ...rest
    } = record;

    const existingMoves = Array.isArray(record["moves"])
      ? record["moves"].filter(
          (mv): mv is string => typeof mv === "string" && mv.trim() !== ""
        )
      : [];

    const moves =
      existingMoves.length > 0
        ? existingMoves
        : LEGACY_MOVE_KEYS.map((key) => record[key]).filter(
            (mv): mv is string => typeof mv === "string" && mv.trim() !== ""
          );

    return {
      ...rest,
      moves,
    };
  });

  return { changed, members: migratedMembers };
}

/**
 * Migrates legacy `move1..move4` fields on `elite_four_teams` documents into
 * `moves: string[]` and removes the legacy keys.
 *
 * Defaults to `--dry-run`. Pass `--execute` to apply updates to Firestore.
 *
 * Usage:
 *   tsx --tsconfig ./tsconfig.app.json scripts/migrations/migrateLegacyMoves.ts [--dry-run | --execute]
 */
async function main() {
  const args = process.argv.slice(2);
  const execute = args.includes("--execute");
  const dryRun = !execute;

  const { collectionGroup, getDocs, query } = await import(
    "firebase/firestore/lite"
  );
  const { db } = await import("../../src/firebase/config");
  const { commitBatchInChunks, TEAMS_COLLECTION } = await import(
    "../../src/firebase/services/common"
  );

  const snapshot = await getDocs(query(collectionGroup(db, TEAMS_COLLECTION)));

  const pendingUpdates: Array<{
    ref: (typeof snapshot.docs)[number]["ref"];
    path: string;
    members: unknown[];
  }> = [];

  for (const docSnap of snapshot.docs) {
    const data = docSnap.data();
    const { changed, members } = migrateLegacyTeamMembers(data["members"]);
    if (changed) {
      pendingUpdates.push({
        ref: docSnap.ref,
        path: docSnap.ref.path,
        members,
      });
    }
  }

  console.log(
    `🔎 Scanned ${snapshot.size} team documents. Found ${pendingUpdates.length} document(s) with legacy move1..move4 fields.`
  );

  for (const item of pendingUpdates) {
    console.log(`  - ${item.path}`);
  }

  if (dryRun) {
    console.log(
      "ℹ️ Dry-run complete. No Firestore writes performed. Pass --execute to apply updates."
    );
    return;
  }

  if (pendingUpdates.length === 0) {
    console.log("✅ Nothing to migrate.");
    return;
  }

  await commitBatchInChunks(pendingUpdates, MAX_BATCH_SIZE, (batch, item) => {
    batch.update(item.ref, {
      members: item.members,
      updatedAt: new Date(),
    });
  });

  console.log(
    `🚀 Migrated ${pendingUpdates.length} team document(s) in chunks of <= ${MAX_BATCH_SIZE}.`
  );
}

if (process.argv[1]?.replace(/\\/g, "/").endsWith("migrateLegacyMoves.ts")) {
  main().catch((error: unknown) => {
    console.error("❌ Migration failed:", error);
    process.exit(1);
  });
}
