import { asc, desc, eq } from "drizzle-orm";

import { calculateCostUsd } from "../config/pricing.js";
import { db } from "../db/client.js";
import {
    claims,
    findings,
    iterations,
    runs,
    type NewClaimRow,
    type NewFindingRow,
    type RunRow,
} from "../db/schema.js";
import { HttpError } from "../utils/httpError.js";
import type { RunFilters } from "../validation/query.schema.js";
import type { RunPayload, ScanSummary } from "../validation/runPayload.schema.js";
import { buildRunFilter } from "./filters.js";
import { scoreRun, type ScoredClaim } from "./scoring.service.js";

export type RunWithCost = RunRow & { costUsd: number | null };

export const withCost = (run: RunRow): RunWithCost => {
    return { ...run, costUsd: calculateCostUsd(run.provider, run.modelTag, run.promptTokens, run.outputTokens) };
};

const toFindingRows = (iterationId: number, scan: ScanSummary): NewFindingRow[] => {
    const rows: NewFindingRow[] = [];

    for (const state of scan.states) {
        rows.push({
            iterationId,
            kind: "state",
            name: state.state,
            state: state.state,
            status: state.status,
            wcag: [],
            message: state.error,
        });

        for (const violation of state.violations) {
            rows.push({
                iterationId,
                kind: "axe",
                name: violation.ruleId,
                state: state.state,
                status: "present",
                impact: violation.impact,
                wcag: violation.wcag,
                message: violation.help,
                nodeCount: violation.nodeCount,
                targets: violation.targets,
            });
        }
    }

    for (const check of scan.checks) {
        rows.push({
            iterationId,
            kind: "check",
            name: check.check,
            status: check.status,
            wcag: [],
            message: check.message,
        });
    }

    return rows;
};

const toClaimRows = (iterationId: number, scoredClaims: ScoredClaim[]): NewClaimRow[] => {
    return scoredClaims.map((claim) => {
        return {
            iterationId,
            description: claim.description,
            wcag: claim.wcag,
            element: claim.element,
            status: claim.status,
            finding: claim.finding,
            verification: claim.verification,
        };
    });
};

export const createRun = async (payload: RunPayload): Promise<RunWithCost> => {
    const existing = await db.query.runs.findFirst({ where: eq(runs.runId, payload.runId) });
    if (existing) {
        throw new HttpError(409, `Run "${payload.runId}" already exists.`);
    }

    const { summary, iterations: scoredIterations } = scoreRun(payload);

    const run = await db.transaction(async (tx) => {
        const [insertedRun] = await tx
            .insert(runs)
            .values({
                runId: payload.runId,
                annotationId: payload.annotationId,
                componentType: payload.componentType,
                category: payload.category,
                model: payload.model,
                modelTag: payload.modelTag,
                provider: payload.provider,
                promptType: payload.promptType,
                maxIterations: payload.maxIterations,
                stopReason: payload.stopReason,
                startedAt: new Date(payload.startedAt),
                finishedAt: new Date(payload.finishedAt),
                totalDurationMs: payload.totalDurationMs,
                groundTruth: payload.groundTruth,
                ...summary,
            })
            .returning();

        for (const scored of scoredIterations) {
            const { scan, claims: scoredClaims, ...iterationColumns } = scored;

            const [insertedIteration] = await tx
                .insert(iterations)
                .values({ runId: payload.runId, ...iterationColumns })
                .returning({ id: iterations.id });

            if (scan) {
                const findingRows = toFindingRows(insertedIteration.id, scan);
                if (findingRows.length > 0) {
                    await tx.insert(findings).values(findingRows);
                }
            }

            if (scoredClaims.length > 0) {
                await tx.insert(claims).values(toClaimRows(insertedIteration.id, scoredClaims));
            }
        }

        return insertedRun;
    });

    return withCost(run);
};

export const listRuns = async (filters: RunFilters): Promise<RunWithCost[]> => {
    const rows = await db.select().from(runs).where(buildRunFilter(filters)).orderBy(desc(runs.startedAt));

    return rows.map(withCost);
};

export const getRun = async (runId: string) => {
    const run = await db.query.runs.findFirst({
        where: eq(runs.runId, runId),
        with: {
            iterations: {
                orderBy: [asc(iterations.iteration)],
                with: { findings: true, claims: true },
            },
        },
    });

    if (!run) {
        throw new HttpError(404, `Run "${runId}" not found.`);
    }

    return { ...run, costUsd: withCost(run).costUsd };
};

export const deleteRun = async (runId: string): Promise<void> => {
    const deleted = await db.delete(runs).where(eq(runs.runId, runId)).returning({ runId: runs.runId });

    if (deleted.length === 0) {
        throw new HttpError(404, `Run "${runId}" not found.`);
    }
};
