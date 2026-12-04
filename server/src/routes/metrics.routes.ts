import { Router } from "express";

import * as metricsController from "../controllers/metrics.controller.js";

export const metricsRouter = Router();

metricsRouter.get("/summary", metricsController.getSummary);
metricsRouter.get("/by-iteration", metricsController.getMetricsByIteration);
metricsRouter.get("/iterations", metricsController.getIterationCurve);
metricsRouter.get("/unresolved", metricsController.getUnresolvedIssues);
metricsRouter.get("/filters", metricsController.getFilterOptions);
