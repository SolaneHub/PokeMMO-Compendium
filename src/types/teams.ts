import { z } from "zod";

import { StrategyStepSchema } from "@/types/strategy";

export const TeamStatusSchema = z.enum([
  "draft",
  "pending",
  "approved",
  "rejected",
]);
export type TeamStatus = z.infer<typeof TeamStatusSchema>;

const LEGACY_MOVE_KEYS = ["move1", "move2", "move3", "move4"] as const;

function normalizeLegacyTeamMember(raw: unknown): unknown {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return raw;
  }

  const record = raw as Record<string, unknown>;
  const hasLegacyKeys = LEGACY_MOVE_KEYS.some((key) => key in record);
  const existingMoves = Array.isArray(record["moves"])
    ? record["moves"]
    : undefined;

  const {
    move1: _move1,
    move2: _move2,
    move3: _move3,
    move4: _move4,
    ...rest
  } = record;

  if ((!existingMoves || existingMoves.length === 0) && hasLegacyKeys) {
    const legacyMoves = LEGACY_MOVE_KEYS.map((key) => record[key]).filter(
      (mv): mv is string => typeof mv === "string" && mv.trim() !== ""
    );
    return {
      ...rest,
      moves: legacyMoves,
    };
  }

  return rest;
}

const TeamMemberObjectSchema = z.object({
  name: z.string(),
  item: z.string(),
  ability: z.string(),
  nature: z.string(),
  evs: z.string(),
  ivs: z.string(),
  moves: z.array(z.string()),
  dexId: z.union([z.number(), z.string()]).nullable().optional(),
});

export const TeamMemberSchema = z.preprocess(
  normalizeLegacyTeamMember,
  TeamMemberObjectSchema
);

export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const FirestoreTimestampSchema = z.union([
  z.date(),
  z.string(),
  z.number(),
  z.custom<{ toDate: () => Date }>(
    (val) =>
      typeof val === "object" &&
      val !== null &&
      "toDate" in val &&
      typeof (val as { toDate: unknown }).toDate === "function"
  ),
  z.looseObject({
    seconds: z.number(),
  }),
]);
export type FirestoreTimestamp = z.infer<typeof FirestoreTimestampSchema>;

export const TeamSchema = z.object({
  id: z.string().optional(),
  userId: z.string().optional(),
  ownerId: z.string().optional(),
  name: z.string(),
  region: z.string().nullable(),
  members: z.array(TeamMemberSchema.nullable()),
  strategies: z
    .record(z.string(), z.record(z.string(), z.array(StrategyStepSchema)))
    .optional(),
  enemyPools: z.record(z.string(), z.array(z.string())).optional(),
  status: TeamStatusSchema.optional(),
  isPublic: z.boolean().optional(),
  adminNotes: z.string().optional(),
  approvedBy: z.string().optional(),
  createdAt: FirestoreTimestampSchema.optional(),
  updatedAt: FirestoreTimestampSchema.optional(),
});

export type Team = z.infer<typeof TeamSchema>;
