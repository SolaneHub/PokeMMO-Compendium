import { z } from "zod";

import { StrategyStepSchema } from "@/types/strategy";

export const TeamMemberSchema = z.object({
  name: z.string(),
  item: z.string(),
  ability: z.string(),
  nature: z.string(),
  evs: z.string(),
  ivs: z.string(),
  moves: z.array(z.string()),
  dexId: z.union([z.number(), z.string()]).nullable().optional(),
});

export type TeamMember = z.infer<typeof TeamMemberSchema>;

export const TeamSchema = z.object({
  id: z.string().optional(),
  name: z.string(),
  region: z.string().nullable(),
  members: z.array(TeamMemberSchema.nullable()),
  strategies: z
    .record(z.string(), z.record(z.string(), z.array(StrategyStepSchema)))
    .optional(),
  enemyPools: z.record(z.string(), z.array(z.string())).optional(),
  createdAt: z.string().optional(),
  updatedAt: z.string().optional(),
});

export type Team = z.infer<typeof TeamSchema>;
