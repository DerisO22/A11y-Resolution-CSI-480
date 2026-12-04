import { and, eq, type SQL } from "drizzle-orm";

import { runs } from "../db/schema.js";
import type { RunFilters } from "../validation/query.schema.js";

export const buildRunFilter = (filters: RunFilters): SQL | undefined => {
    const conditions: SQL[] = [];

    if (filters.model) {
        conditions.push(eq(runs.model, filters.model));
    }

    if (filters.promptType) {
        conditions.push(eq(runs.promptType, filters.promptType));
    }

    if (filters.annotationId) {
        conditions.push(eq(runs.annotationId, filters.annotationId));
    }

    if (filters.category) {
        conditions.push(eq(runs.category, filters.category));
    }

    if (filters.componentType) {
        conditions.push(eq(runs.componentType, filters.componentType));
    }

    if (filters.provider) {
        conditions.push(eq(runs.provider, filters.provider));
    }

    if (filters.maxIterations) {
        conditions.push(eq(runs.maxIterations, filters.maxIterations));
    }

    return and(...conditions);
};
