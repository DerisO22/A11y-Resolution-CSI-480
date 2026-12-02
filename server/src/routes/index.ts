import { Router } from "express";

import { metricsRouter } from "./metrics.routes.js";
import { runsRouter } from "./runs.routes.js";

export const apiRouter = Router();

apiRouter.get("/health", (_req, res) => {
    res.json({ status: "ok" });
});

apiRouter.use("/runs", runsRouter);
apiRouter.use("/metrics", metricsRouter);
