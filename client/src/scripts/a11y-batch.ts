import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { parseArgs } from "node:util";

import { DEFAULT_ITERATIONS, resolveModelTag } from "../consts/models";
import type { Annotation } from "../types/annotations";

type PromptType = "code-only" | "guided";

interface Job {
    annotationPath: string;
    annotationId: string;
    promptType: PromptType;
}

const DATASET_DIR = "dataset";

const jobKey = (annotationId: string, promptType: string): string => {
    return `${annotationId}|${promptType}`;
};

const findAnnotationPaths = async (): Promise<string[]> => {
    const entries = await readdir(DATASET_DIR, { recursive: true });

    return entries
        .filter((entry) => path.basename(entry) === "annotation.json")
        .map((entry) => path.join(DATASET_DIR, entry))
        .sort();
};

/** Code-only runs on every component (clean ones measure false alarms); guided runs only on unclean ones. */
const buildJobs = async (only: string | undefined): Promise<Job[]> => {
    const jobs: Job[] = [];

    for (const annotationPath of await findAnnotationPaths()) {
        const annotation = JSON.parse(await readFile(annotationPath, "utf-8")) as Annotation;
        if (only && !annotation.id.includes(only)) {
            continue;
        }

        jobs.push({ annotationPath, annotationId: annotation.id, promptType: "code-only" });

        if (annotation.category === "unclean") {
            jobs.push({ annotationPath, annotationId: annotation.id, promptType: "guided" });
        }
    }

    return jobs;
};

/** Combinations this model already has saved with the same iteration count, so a batch can be resumed. */
const fetchSavedJobs = async (model: string): Promise<Set<string>> => {
    const apiUrl = process.env.A11Y_API_URL ?? "http://localhost:4000";
    const query = new URLSearchParams({ model, maxIterations: String(DEFAULT_ITERATIONS) });

    const response = await fetch(`${apiUrl}/api/runs?${query}`);
    if (!response.ok) {
        throw new Error(`The results server returned ${response.status}.`);
    }

    const runs = (await response.json()) as Array<{ annotationId: string; promptType: string }>;

    return new Set(runs.map((run) => jobKey(run.annotationId, run.promptType)));
};

/** Loads the model before the first run, so load time isn't counted in the first run's model time. */
const warmUpModel = async (modelTag: string): Promise<void> => {
    const ollamaUrl = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";
    console.log(`Loading ${modelTag}...`);

    const response = await fetch(`${ollamaUrl}/api/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: modelTag, prompt: "", keep_alive: "30m" }),
    });

    if (!response.ok) {
        throw new Error(`Ollama couldn't load "${modelTag}" (${response.status}): ${await response.text()}`);
    }
};

const runJob = (model: string, job: Job): Promise<number> => {
    return new Promise((resolve, reject) => {
        const child = spawn(
            "pnpm",
            [
                "exec", "tsx", "./src/scripts/a11y-fix.ts",
                "--model", model,
                "--files", job.annotationPath,
                "--type", job.promptType,
                "--n", String(DEFAULT_ITERATIONS),
            ],
            { stdio: "inherit" },
        );

        child.on("error", reject);
        child.on("close", (code) => {
            resolve(code ?? 1);
        });
    });
};

const runBatch = async () => {
    if (existsSync(".env")) {
        process.loadEnvFile(".env");
    }

    const { values } = parseArgs({
        options: {
            model: { type: "string" },
            only: { type: "string" },
            force: { type: "boolean", default: false },
        },
        allowPositionals: true,
    });

    if (!values.model) {
        throw new Error("Usage: pnpm a11y-batch --model <ollama tag> [--only <part of an annotation id>] [--force]");
    }

    const model = values.model;
    const jobs = await buildJobs(values.only);

    let saved: Set<string>;
    try {
        saved = values.force ? new Set() : await fetchSavedJobs(model);
    } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        throw new Error(`Can't reach the results server (${message}). Start it with "pnpm dev" in server/ first.`);
    }

    const pending = jobs.filter((job) => !saved.has(jobKey(job.annotationId, job.promptType)));
    console.log(
        `${model}: ${jobs.length} jobs, ${jobs.length - pending.length} already saved, ` +
            `${pending.length} to run (${DEFAULT_ITERATIONS} iterations each).`,
    );

    if (pending.length === 0) {
        return;
    }

    await warmUpModel(resolveModelTag(model));

    for (const [index, job] of pending.entries()) {
        console.log(`\n[${index + 1}/${pending.length}] ${job.annotationId} (${job.promptType})`);
        await runJob(model, job);
    }

    // Crashed runs and runs where Ollama couldn't be reached aren't uploaded, so check what actually got saved.
    const savedNow = await fetchSavedJobs(model);
    const missing = pending.filter((job) => !savedNow.has(jobKey(job.annotationId, job.promptType)));

    console.log(`\nSaved ${pending.length - missing.length}/${pending.length} runs.`);
    for (const job of missing) {
        console.log(`  not saved: ${job.annotationId} (${job.promptType})`);
    }

    if (missing.length > 0) {
        console.log("Run the same command again to retry only the missing ones.");
        process.exitCode = 1;
    }
};

runBatch().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
});
