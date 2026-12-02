import type { AnnotationViolation } from "./annotations";
import type { StoryStatus } from "./runner";

/**
 * The body POSTed to the server's /api/runs.
 * Keep in sync with server/src/validation/runPayload.schema.ts.
 */

export type IterationOutcome = "applied" | "model_error" | "unchanged" | "broke";

export type StopReason = "completed" | "nothing_left" | "model_error" | "unchanged" | "broke" | "crashed";

export interface ClaimRecord {
    description: string;
    wcag: string[];
    element: string;
    status: string;
    finding?: string | null;
}

export interface ViolationSummary {
    ruleId: string;
    impact: string | null;
    wcag: string[];
    help: string;
    nodeCount: number;
    targets: string[];
}

export interface ScanSummary {
    durationMs: number;
    states: Array<{
        state: string;
        status: StoryStatus;
        error: string | null;
        violations: ViolationSummary[];
    }>;
    checks: Array<{
        check: string;
        status: StoryStatus;
        message: string | null;
    }>;
}

export interface IterationRecord {
    iteration: number;
    outcome: IterationOutcome;
    error: string | null;
    modelMs: number;
    /** Writing the file plus waiting for Vite. null when nothing was written. */
    applyMs: number | null;
    promptTokens: number;
    outputTokens: number;
    claims: ClaimRecord[];
    inputCode: string;
    outputCode: string | null;
    rawOutput: string | null;
    /** null when the code wasn't applied (model error or unchanged file). */
    scan: ScanSummary | null;
}

export interface RunRecord {
    runId: string;
    annotationId: string;
    componentType: string;
    category: "clean" | "unclean";
    model: string;
    modelTag: string;
    provider: string;
    promptType: "code-only" | "guided";
    maxIterations: number;
    stopReason: StopReason;
    startedAt: string;
    finishedAt: string;
    totalDurationMs: number;
    groundTruth: AnnotationViolation[];
    baseline: ScanSummary;
    iterations: IterationRecord[];
}
