import type { Request, Response } from "express";

import * as runsService from "../services/runs.service.js";
import { runFiltersSchema, runIdParamsSchema } from "../validation/query.schema.js";
import type { RunPayload } from "../validation/runPayload.schema.js";

export const createRun = async (req: Request, res: Response): Promise<void> => {
    const run = await runsService.createRun(req.body as RunPayload);
    res.status(201).json(run);
};

export const listRuns = async (req: Request, res: Response): Promise<void> => {
    const filters = runFiltersSchema.parse(req.query);
    res.json(await runsService.listRuns(filters));
};

export const getRun = async (req: Request, res: Response): Promise<void> => {
    const { runId } = runIdParamsSchema.parse(req.params);
    res.json(await runsService.getRun(runId));
};

export const deleteRun = async (req: Request, res: Response): Promise<void> => {
    const { runId } = runIdParamsSchema.parse(req.params);
    await runsService.deleteRun(runId);
    res.status(204).end();
};
