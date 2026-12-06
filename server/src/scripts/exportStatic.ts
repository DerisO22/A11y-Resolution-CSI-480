import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { closeDatabase, migrateDatabase } from "../db/client.js";
import {
    getFilterOptions,
    getIterationCurve,
    getMetricsByIteration,
    getRunIterations,
    getSummary,
    getUnresolvedIssues,
} from "../services/metrics.service.js";
import { listRuns } from "../services/runs.service.js";

/**
 * Writes the same data the GET endpoints return as static JSON files, for a GitHub Pages site
 * that can't call this API. Usage: pnpm export:static --out ../webpage/public/data
 */
const exportStatic = async () => {
    const { values } = parseArgs({
        options: { out: { type: "string", default: "../webpage/public/data" } },
        allowPositionals: true,
    });
    const outDir = path.resolve(values.out);

    await migrateDatabase();
    await mkdir(outDir, { recursive: true });

    const files: Record<string, unknown> = {
        "runs.json": await listRuns({}),
        "filters.json": await getFilterOptions(),
        "summary-by-model.json": await getSummary(["model"], {}),
        "summary-by-model-prompt-type.json": await getSummary(["model", "promptType"], {}),
        "summary-by-component-model.json": await getSummary(["annotationId", "model"], {}),
        "summary-by-category-model.json": await getSummary(["category", "model"], {}),
        "by-iteration-model-prompt-type.json": await getMetricsByIteration(["model", "promptType"], {}),
        "by-iteration-category-model-prompt-type.json": await getMetricsByIteration(["category", "model", "promptType"], {}),
        "iterations.json": await getIterationCurve({}),
        "run-iterations.json": await getRunIterations({}),
        "unresolved.json": await getUnresolvedIssues({}),
    };

    for (const [fileName, data] of Object.entries(files)) {
        await writeFile(path.join(outDir, fileName), JSON.stringify(data, null, 4), "utf-8");
    }

    console.log(`Wrote ${Object.keys(files).length} files to ${outDir}`);
    await closeDatabase();
};

exportStatic().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
