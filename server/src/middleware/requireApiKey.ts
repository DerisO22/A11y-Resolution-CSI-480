import type { NextFunction, Request, Response } from "express";

import { env } from "../config/env.js";
import { HttpError } from "../utils/httpError.js";

/** Protects writes. The pipeline sends the key in the x-api-key header. */
export const requireApiKey = (req: Request, _res: Response, next: NextFunction): void => {
    if (!env.INGEST_API_KEY) {
        throw new HttpError(503, "Writes are disabled: set INGEST_API_KEY in the server's .env.");
    }

    if (req.header("x-api-key") !== env.INGEST_API_KEY) {
        throw new HttpError(401, "Missing or invalid x-api-key header.");
    }

    next();
};
