import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

/** Replaces req.body with the parsed value. Invalid bodies reach the error handler as a ZodError. */
export const validateBody = (schema: ZodType) => {
    return (req: Request, _res: Response, next: NextFunction): void => {
        req.body = schema.parse(req.body);
        next();
    };
};
