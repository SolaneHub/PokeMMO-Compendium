import { z } from "zod";

import { StrategyStepSchema } from "@/types/strategy";

export const TeamMemberSchema = z.object({
  name: z.string(),
  item: z.string(),
  ability: z.string(),
  nature: z.string(),
  evs: z.string(),
  ivs: z.string().optional(),
  moves: z.array(z.string()),
  dexId: z.union([z.number(), z.string()]).nullable().optional(),
});

export type TeamMember = z.infer<typeof TeamMemberSchema>;

/** region -> sorted trainer names that have a strategy file on disk */
export const TeamCoverageSchema = z.record(z.string(), z.array(z.string()));

export type TeamCoverage = z.infer<typeof TeamCoverageSchema>;

/** Minimal summary stored in public/data/teams/index.json (no strategy trees, no dead metadata). */
export const TeamSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string(),
  region: z.string().nullable().optional(),
  members: z.array(TeamMemberSchema.nullable()),
  coverage: TeamCoverageSchema.optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type TeamSummary = z.infer<typeof TeamSummarySchema>;

/** Minimal on-disk payload at public/data/teams/<teamId>/<regionSlug>/<memberSlug>.json. */
export const MemberStrategyFileSchema = z.object({
  enemyPool: z.array(z.string()),
  strategies: z.record(z.string(), z.array(StrategyStepSchema)),
});

export type MemberStrategyFile = z.infer<typeof MemberStrategyFileSchema>;

/** Full in-memory team model used by the DEV-only editor (/my-teams).
 * Both strategies and enemyPools are keyed by region -> memberName to prevent
 * cross-region collisions (e.g. Kanto vs Johto Bruno/Lance).
 */
export const TeamSchema = TeamSummarySchema.extend({
  strategies: z
    .record(
      z.string(),
      z.record(z.string(), z.record(z.string(), z.array(StrategyStepSchema)))
    )
    .optional(),
  enemyPools: z
    .record(z.string(), z.record(z.string(), z.array(z.string())))
    .optional(),
});

export type Team = z.infer<typeof TeamSchema>;
