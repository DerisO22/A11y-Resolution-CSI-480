import type { Request, Response } from "express";

import * as metricsService from "../services/metrics.service.js";
import { runFiltersSchema, summaryQuerySchema } from "../validation/query.schema.js";

export const getSummary = async (req: Request, res: Response): Promise<void> => {
    const { groupBy, ...filters } = summaryQuerySchema.parse(req.query);
    res.json(await metricsService.getSummary(groupBy, filters));
};

export const getMetricsByIteration = async (req: Request, res: Response): Promise<void> => {
    const { groupBy, ...filters } = summaryQuerySchema.parse(req.query);
    res.json(await metricsService.getMetricsByIteration(groupBy, filters));
};

export const getIterationCurve = async (req: Request, res: Response): Promise<void> => {
    const filters = runFiltersSchema.parse(req.query);
    res.json(await metricsService.getIterationCurve(filters));
};

export const getUnresolvedIssues = async (req: Request, res: Response): Promise<void> => {
    const filters = runFiltersSchema.parse(req.query);
    res.json(await metricsService.getUnresolvedIssues(filters));
};

export const getFilterOptions = async (_req: Request, res: Response): Promise<void> => {
    res.json(await metricsService.getFilterOptions());
};
