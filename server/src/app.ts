import cors from "cors";
import express from "express";

import { corsOrigins } from "./config/env.js";
import { errorHandler, notFoundHandler } from "./middleware/errorHandler.js";
import { apiRouter } from "./routes/index.js";

export const createApp = () => {
    const app = express();

    app.use(cors({ origin: corsOrigins }));
    // A run carries every iteration's code and raw model output, so allow larger bodies than the 100kb default.
    app.use(express.json({ limit: "10mb" }));

    app.use("/api", apiRouter);

    app.use(notFoundHandler);
    app.use(errorHandler);

    return app;
};
