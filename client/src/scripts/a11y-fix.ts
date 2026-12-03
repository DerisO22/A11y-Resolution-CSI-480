import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

import { CODE_ONLY_SYSTEM_PROMPT, GUIDED_SYSTEM_PROMPT } from "../consts/prompts";
import type { IterationRecord, RunRecord, StopReason } from "../types/metrics";
import type { IterationScan } from "../types/runner";
import { extractArgsFromCommand } from "./extractArgsFromCommand";
import { promptModel } from "./model/call";
import { buildUserPrompt } from "./prompt/buildUserPrompt";
import { readAnnotation } from "./readAnnotation";
import { restoreOriginalFile } from "./restoreOriginal";
import { outputScanOverview } from "./runner/outputScans";
import { scanStoryForIteration } from "./runner/scanStoryForIteration";
import { toScanSummary } from "./runner/summarizeScan";
import { saveRunRecord } from "./saveTestData";

const OLLAMA_MODELS: Record<string, string> = {
    deepseek: "deepseek-r1:8b",
    llama: "llama3.1:8b",
};

// Every model goes through Ollama for now. Set this per model once the OpenAI/Claude calls exist.
const PROVIDER = "ollama";

const VITE_SETTLE_MS = 500;

/**
 *  Annotations will contain the paths to:
 *      - Editable component file
 *      - Story file that handles component states
 *      - filepath to the original component
 *
 *  Flow
 *      1. Build out the initial prompt to the LLM based on prompt-type ("guided" or "code-only")
 *          Violation-Guided (Unclean Components Only):
 *              - Get the raw file contents from the original.
 *              - Do a pre-testing a11y test/scan for violations. Add to prompt.
 *              - More system-prompt like prompt that give the role of the system and what it's meant to do
 *
 *          Code-Only (Clean and Unclean Components):
 *              - Get the raw file contents from the original.
 *              - Don't include violations at all, and still test/scan for them.
 *              - system-prompt that neutral so that it doesn't know if the component has a11y violations.
 *
 *      2. Make API calls to whatever model (local for now with Ollama)
 *      3. Model will output the full file contents, so we can just write that to the editable JSON.
 *
 *      4. Storybook seems to have a pre and post test runner that can help with tests on iterations.
 *              - This means that after the write happens for the editable file, the storybook canvas
 *                will re-render and then redo the play functions and axe scans using the post-runner.
 *
 *      5. This will iterate N number of times.
 *      6. Accumulate results on each iteration.
 *      7. Format that into the proper database schema and write those to DB.
 *      8. Then test with other models and since results are stored on db, can build
 *         a data visualization page for these (deployed on github pages).
 */

export const A11yFix = async () => {
    if (existsSync(".env")) {
        process.loadEnvFile(".env");
    }

    const testOptions = extractArgsFromCommand();
    const annotation = await readAnnotation(testOptions.files[0]);

    const startedAt = new Date();
    const runStartedMs = performance.now();
    const timestamp = startedAt.toISOString().replace(/[:.]/g, "-");
    const safeModel = testOptions.model.replace(/[^\w.-]/g, "-");
    const promptType = testOptions.type ?? "code-only";
    const runId = `${safeModel}-${promptType}-${timestamp}`;
    const runDir = path.join("results", annotation.id, runId);
    const modelTag = OLLAMA_MODELS[testOptions.model] ?? testOptions.model;
    const isGuided = promptType === "guided";
    const maxIterations = testOptions.repeatNumber ?? 1;

    const workingPath = path.resolve(annotation.files.working);
    const filePaths = { editablePath: annotation.files.working, originalPath: annotation.files.original };

    await restoreOriginalFile(filePaths);

    const baseline = await scanStoryForIteration(annotation, { runId, iteration: 0 });
    outputScanOverview(baseline);

    let latest = baseline;
    let stopReason: StopReason = "completed";
    const iterationRecords: IterationRecord[] = [];

    try {
        for (let iteration = 1; iteration <= maxIterations; iteration++) {
            if (isGuided && !hasRemainingIssues(latest)) {
                console.log(`Nothing left to fix after iteration ${iteration - 1}. Stopping early.`);
                stopReason = "nothing_left";
                break;
            }

            const code = await readFile(workingPath, "utf-8");
            const systemPrompt = isGuided ? GUIDED_SYSTEM_PROMPT : CODE_ONLY_SYSTEM_PROMPT;
            const userPrompt = buildUserPrompt(code, isGuided ? latest : undefined);

            const output = await promptModel(systemPrompt, userPrompt, modelTag);
            console.log(
                `Iteration ${iteration}: ${output.claims.length} claims, ` +
                    `${output.promptTokens} prompt / ${output.outputTokens} output tokens, ` +
                    `${Math.round(output.durationMs)} ms`,
            );

            const iterationDir = path.join(runDir, `iter-${iteration}`);
            await mkdir(iterationDir, { recursive: true });
            await writeFile(path.join(iterationDir, "model-raw.txt"), output.raw ?? "", "utf-8");
            await writeFile(path.join(iterationDir, "claims.json"), JSON.stringify(output.claims, null, 4), "utf-8");

            const record: IterationRecord = {
                iteration,
                outcome: "model_error",
                error: output.error,
                modelMs: output.durationMs,
                applyMs: null,
                promptTokens: output.promptTokens,
                outputTokens: output.outputTokens,
                claims: output.claims,
                inputCode: code,
                outputCode: output.code,
                rawOutput: output.raw,
                scan: null,
            };
            iterationRecords.push(record);

            if (!output.ok || output.code === null) {
                console.error(`Iteration ${iteration}: model output couldn't be used (${output.error}). Stopping.`);
                
                // A failed request (Ollama down, wrong tag) says nothing about the model, so the run isn't uploaded.
                stopReason = output.errorKind === "request" ? "crashed" : "model_error";
                break;
            }

            await writeFile(path.join(iterationDir, "model-output.tsx"), output.code, "utf-8");

            if (output.code.trim() === code.trim()) {
                console.log(`Iteration ${iteration}: model returned the file unchanged. Stopping.`);
                record.outcome = "unchanged";
                stopReason = "unchanged";
                break;
            }

            const applyStartedMs = performance.now();
            await writeFile(workingPath, output.code, "utf-8");
            await sleep(VITE_SETTLE_MS);
            record.applyMs = performance.now() - applyStartedMs;

            latest = await scanStoryForIteration(annotation, { runId, iteration });
            outputScanOverview(latest);
            record.scan = toScanSummary(latest);
            record.outcome = "applied";

            const componentBroke = latest.states.every((state) => state.status !== "passed");
            if (componentBroke) {
                console.error(
                    `Iteration ${iteration}: the component no longer renders. ` +
                        `Check ${path.join(iterationDir, "model-output.tsx")} and the Storybook terminal for the Vite error.`,
                );
                record.outcome = "broke";
                stopReason = "broke";
                break;
            }
        }
    } catch (error) {
        stopReason = "crashed";
        throw error;
    } finally {
        await restoreOriginalFile(filePaths);

        const runRecord: RunRecord = {
            runId,
            annotationId: annotation.id,
            componentType: annotation.componentType,
            category: annotation.category,
            model: testOptions.model,
            modelTag,
            provider: PROVIDER,
            promptType,
            maxIterations,
            stopReason,
            startedAt: startedAt.toISOString(),
            finishedAt: new Date().toISOString(),
            totalDurationMs: performance.now() - runStartedMs,
            groundTruth: annotation.violations,
            baseline: toScanSummary(baseline),
            iterations: iterationRecords,
        };

        await saveRunRecord(runRecord, runDir);
    }
};

const hasRemainingIssues = (scan: IterationScan): boolean => {
    const hasViolations = scan.mergedViolations.length > 0;
    const hasFailedChecks = scan.checks.some((check) => check.status === "failed");
    const hasUnreachedStates = scan.states.some((state) => state.status !== "passed");

    return hasViolations || hasFailedChecks || hasUnreachedStates;
};

A11yFix().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
