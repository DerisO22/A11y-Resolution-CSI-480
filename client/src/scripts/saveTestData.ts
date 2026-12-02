import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import type { RunRecord } from "../types/metrics";

/** Sends a run to the server. Reads the env each call, so it works after .env is loaded. */
export const postRunRecord = async (record: RunRecord): Promise<void> => {
    const apiUrl = process.env.A11Y_API_URL ?? "http://localhost:4000";

    const response = await fetch(`${apiUrl}/api/runs`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "x-api-key": process.env.A11Y_API_KEY ?? "",
        },
        body: JSON.stringify(record),
    });

    if (!response.ok) {
        throw new Error(`API returned ${response.status}: ${await response.text()}`);
    }
};

/**
 * Always writes run.json next to the iteration folders first, so a run is never lost.
 * Crashed runs are kept locally but not uploaded, since they'd skew the metrics.
 */
export const saveRunRecord = async (record: RunRecord, runDir: string): Promise<void> => {
    await mkdir(runDir, { recursive: true });
    const backupPath = path.join(runDir, "run.json");
    await writeFile(backupPath, JSON.stringify(record, null, 4), "utf-8");

    if (record.stopReason === "crashed") {
        console.warn(`Run crashed, so it wasn't uploaded. Saved locally: ${backupPath}`);
        return;
    }

    try {
        await postRunRecord(record);
        console.log(`Saved run ${record.runId} to the database.`);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        console.error(`Couldn't save run ${record.runId} to the database: ${message}`);
        console.error(`Upload it later with: pnpm a11y-upload ${backupPath}`);
    }
};
