import { Router } from "express";

import * as runsController from "../controllers/runs.controller.js";
import { requireApiKey } from "../middleware/requireApiKey.js";
import { validateBody } from "../middleware/validateBody.js";
import { runPayloadSchema } from "../validation/runPayload.schema.js";

export const runsRouter = Router();

runsRouter.get("/", runsController.listRuns);
runsRouter.get("/:runId", runsController.getRun);
runsRouter.post("/", requireApiKey, validateBody(runPayloadSchema), runsController.createRun);
runsRouter.delete("/:runId", requireApiKey, runsController.deleteRun);
