import { z } from "zod";

import { CATEGORIES, GROUP_FIELDS, PROMPT_TYPES } from "../types/domain.js";

export const runFiltersSchema = z.object({
    model: z.string().optional(),
    promptType: z.enum(PROMPT_TYPES).optional(),
    annotationId: z.string().optional(),
    category: z.enum(CATEGORIES).optional(),
    componentType: z.string().optional(),
    provider: z.string().optional(),
    maxIterations: z.coerce.number().int().positive().optional(),
});

/** ?groupBy=model,promptType */
export const summaryQuerySchema = runFiltersSchema.extend({
    groupBy: z
        .string()
        .default("model")
        .transform((value) => value.split(",").map((field) => field.trim()).filter((field) => field !== ""))
        .pipe(z.array(z.enum(GROUP_FIELDS)).min(1)),
});

export const runIdParamsSchema = z.object({
    runId: z.string().min(1),
});

export type RunFilters = z.infer<typeof runFiltersSchema>;
