import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import type { Annotation } from "../types/annotations";

/**
 * Paths are relative to where pnpm runs (client/), like every other path in the annotation.
 * A leading "/" is ignored so "--files /dataset/..." still works.
 */
export const readAnnotation = async (filePath: string): Promise<Annotation> => {
    const annotationPath = path.isAbsolute(filePath) && existsSync(filePath)
        ? filePath
        : path.resolve(filePath.replace(/^\/+/, ""));

    const contents = await readFile(annotationPath, "utf-8");

    return JSON.parse(contents) as Annotation;
};
