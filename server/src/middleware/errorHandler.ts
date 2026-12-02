import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

import { HttpError } from "../utils/httpError.js";

export const notFoundHandler = (req: Request, res: Response): void => {
    res.status(404).json({ error: `No route for ${req.method} ${req.originalUrl}` });
};

export const errorHandler = (error: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (error instanceof ZodError) {
        res.status(400).json({
            error: "Invalid request",
            issues: error.issues.map((issue) => {
                return { path: issue.path.join("."), message: issue.message };
            }),
        });
        return;
    }

    if (error instanceof HttpError) {
        res.status(error.status).json({ error: error.message });
        return;
    }

    console.error(error);
    res.status(500).json({ error: "Internal server error" });
};
