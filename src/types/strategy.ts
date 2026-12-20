import { z } from "zod";

export type StrategyBranchKind = "ai" | "option" | "unexpected";

export const StrategyBranchKindSchema = z.enum(["ai", "option", "unexpected"]);

export interface StrategyVariation {
  type?: string | undefined;
  name?: string | undefined;
  kind?: StrategyBranchKind | undefined;
  warning?: string | undefined;
  steps?: StrategyStep[] | undefined;
}

export const StrategyVariationSchema: z.ZodType<StrategyVariation> = z.lazy(
  () =>
    z.object({
      type: z.string().optional(),
      name: z.string().optional(),
      kind: StrategyBranchKindSchema.optional(),
      warning: z.string().optional(),
      steps: z.array(z.lazy(() => StrategyStepSchema)).optional(),
    })
);

export interface StrategyStep {
  id?: string | undefined;
  type?: string | undefined;
  player?: string | undefined;
  actions?: string[] | undefined;
  tip?: string | undefined;
  warning?: string | undefined;
  variations?: StrategyVariation[] | undefined;
}

export const StrategyStepSchema: z.ZodType<StrategyStep> = z.lazy(() =>
  z.object({
    id: z.string().optional(),
    type: z.string().optional(),
    player: z.string().optional(),
    actions: z.array(z.string()).optional(),
    tip: z.string().optional(),
    warning: z.string().optional(),
    variations: z.array(StrategyVariationSchema).optional(),
  })
);
