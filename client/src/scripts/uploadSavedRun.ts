import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import type { RunRecord } from "../types/metrics";
import { postRunRecord } from "./saveTestData";

/** pnpm a11y-upload results/<annotation>/<runId>/run.json [more run.json files...] */
const uploadSavedRuns = async () => {
    if (existsSync(".env")) {
        process.loadEnvFile(".env");
    }

    const files = process.argv.slice(2).filter((arg) => arg !== "--");
    if (files.length === 0) {
        throw new Error("Usage: pnpm a11y-upload <path/to/run.json> [...]");
    }

    for (const file of files) {
        const record = JSON.parse(await readFile(file, "utf-8")) as RunRecord;
        await postRunRecord(record);
        console.log(`Uploaded ${record.runId}`);
    }
};

uploadSavedRuns().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
