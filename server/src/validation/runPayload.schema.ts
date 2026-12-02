import { z } from "zod";

import { CATEGORIES, ITERATION_OUTCOMES, PROMPT_TYPES, STOP_REASONS, STORY_STATUSES } from "../types/domain.js";

const storyStatus = z.enum(STORY_STATUSES);

const violationSummary = z.object({
    ruleId: z.string(),
    impact: z.string().nullable(),
    wcag: z.array(z.string()),
    help: z.string(),
    nodeCount: z.number().int().nonnegative(),
    targets: z.array(z.string()),
});

export const scanSummarySchema = z.object({
    durationMs: z.number().nonnegative(),
    states: z.array(
        z.object({
            state: z.string(),
            status: storyStatus,
            error: z.string().nullable(),
            violations: z.array(violationSummary),
        }),
    ),
    checks: z.array(
        z.object({
            check: z.string(),
            status: storyStatus,
            message: z.string().nullable(),
        }),
    ),
});

// Claims come straight from model output, so malformed fields fall back instead of rejecting the whole run.
const claimSchema = z.object({
    description: z.string().catch(""),
    wcag: z.array(z.string()).catch([]),
    element: z.string().catch(""),
    status: z.string().catch("unknown"),
    finding: z.string().nullable().catch(null),
});

const groundTruthViolation = z.object({
    id: z.string(),
    description: z.string(),
    wcag: z.array(z.string()),
    axeRule: z.string().nullable().optional(),
    detectedBy: z.string(),
    check: z.string().nullable().optional(),
    states: z.array(z.string()),
});

const iterationSchema = z.object({
    iteration: z.number().int().positive(),
    outcome: z.enum(ITERATION_OUTCOMES),
    error: z.string().nullable(),
    modelMs: z.number().nonnegative(),
    applyMs: z.number().nonnegative().nullable(),
    promptTokens: z.number().int().nonnegative(),
    outputTokens: z.number().int().nonnegative(),
    claims: z.array(claimSchema),
    inputCode: z.string(),
    outputCode: z.string().nullable(),
    rawOutput: z.string().nullable(),
    scan: scanSummarySchema.nullable(),
});

export const runPayloadSchema = z.object({
    runId: z.string().min(1),
    annotationId: z.string().min(1),
    componentType: z.string().min(1),
    category: z.enum(CATEGORIES),
    model: z.string().min(1),
    modelTag: z.string().min(1),
    provider: z.string().min(1),
    promptType: z.enum(PROMPT_TYPES),
    maxIterations: z.number().int().positive(),
    stopReason: z.enum(STOP_REASONS),
    startedAt: z.iso.datetime(),
    finishedAt: z.iso.datetime(),
    totalDurationMs: z.number().nonnegative(),
    groundTruth: z.array(groundTruthViolation),
    baseline: scanSummarySchema,
    iterations: z.array(iterationSchema),
});

export type RunPayload = z.infer<typeof runPayloadSchema>;
export type ScanSummary = z.infer<typeof scanSummarySchema>;
export type IterationPayload = RunPayload["iterations"][number];
export type ClaimPayload = IterationPayload["claims"][number];
export type GroundTruthViolation = RunPayload["groundTruth"][number];
