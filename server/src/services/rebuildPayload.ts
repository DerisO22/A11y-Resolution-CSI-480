import type { claims, findings, iterations, RunRow } from "../db/schema.js";
import type { IterationOutcome, StoryStatus } from "../types/domain.js";
import type { GroundTruthViolation, RunPayload, ScanSummary } from "../validation/runPayload.schema.js";

type FindingRow = typeof findings.$inferSelect;
type ClaimRow = typeof claims.$inferSelect;
type IterationRow = typeof iterations.$inferSelect & { findings: FindingRow[]; claims: ClaimRow[] };

export type StoredRun = RunRow & { iterations: IterationRow[] };

const toScanSummary = (iteration: IterationRow): ScanSummary => {
    const stateRows = iteration.findings.filter((finding) => finding.kind === "state");

    return {
        durationMs: iteration.scanMs ?? 0,
        states: stateRows.map((stateRow) => {
            return {
                state: stateRow.name,
                status: stateRow.status as StoryStatus,
                error: stateRow.message,
                violations: iteration.findings
                    .filter((finding) => finding.kind === "axe" && finding.state === stateRow.name)
                    .map((finding) => {
                        return {
                            ruleId: finding.name,
                            impact: finding.impact,
                            wcag: finding.wcag,
                            help: finding.message ?? "",
                            nodeCount: finding.nodeCount ?? 0,
                            targets: finding.targets ?? [],
                        };
                    }),
            };
        }),
        checks: iteration.findings
            .filter((finding) => finding.kind === "check")
            .map((finding) => {
                return { check: finding.name, status: finding.status as StoryStatus, message: finding.message };
            }),
    };
};

/**
 * Rebuilds the payload the pipeline originally sent from the stored rows, so per-iteration
 * metrics can be scored with the exact same scoreRun used on ingest.
 */
export const rebuildPayload = (run: StoredRun): RunPayload => {
    const ordered = [...run.iterations].sort((a, b) => a.iteration - b.iteration);
    const baseline = ordered.find((iteration) => iteration.outcome === "baseline");
    if (!baseline) {
        throw new Error(`Run "${run.runId}" has no baseline iteration.`);
    }

    return {
        runId: run.runId,
        annotationId: run.annotationId,
        componentType: run.componentType,
        category: run.category,
        model: run.model,
        modelTag: run.modelTag,
        provider: run.provider,
        promptType: run.promptType,
        maxIterations: run.maxIterations,
        stopReason: run.stopReason,
        startedAt: run.startedAt.toISOString(),
        finishedAt: run.finishedAt.toISOString(),
        totalDurationMs: run.totalDurationMs,
        groundTruth: run.groundTruth as GroundTruthViolation[],
        baseline: toScanSummary(baseline),
        iterations: ordered
            .filter((iteration) => iteration.outcome !== "baseline")
            .map((iteration) => {
                return {
                    iteration: iteration.iteration,
                    outcome: iteration.outcome as IterationOutcome,
                    error: iteration.error,
                    modelMs: iteration.modelMs ?? 0,
                    applyMs: iteration.applyMs,
                    promptTokens: iteration.promptTokens,
                    outputTokens: iteration.outputTokens,
                    claims: iteration.claims.map((claim) => {
                        return {
                            description: claim.description,
                            wcag: claim.wcag,
                            element: claim.element,
                            status: claim.status,
                            finding: claim.finding,
                        };
                    }),
                    inputCode: iteration.inputCode ?? "",
                    outputCode: iteration.outputCode,
                    rawOutput: iteration.rawOutput,
                    scan: iteration.scanMs === null ? null : toScanSummary(iteration),
                };
            }),
    };
};
