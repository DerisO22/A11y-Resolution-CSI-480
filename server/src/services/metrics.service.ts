import { and, asc, inArray } from "drizzle-orm";

import { db } from "../db/client.js";
import { claims, findings, iterations, runs, type RunRow } from "../db/schema.js";
import type { GroupField } from "../types/domain.js";
import type { RunFilters } from "../validation/query.schema.js";
import { buildRunFilter } from "./filters.js";
import { rebuildPayload } from "./rebuildPayload.js";
import { withCost } from "./runs.service.js";
import { scoreRun, type RunIssueKeys } from "./scoring.service.js";

const sum = (values: number[]): number => {
    return values.reduce((total, value) => total + value, 0);
};

const average = (values: number[]): number | null => {
    if (values.length === 0) {
        return null;
    }

    return sum(values) / values.length;
};

const ratio = (numerator: number, denominator: number): number | null => {
    if (denominator === 0) {
        return null;
    }

    return numerator / denominator;
};

const groupRows = <T>(rows: T[], keyOf: (row: T) => string): Map<string, T[]> => {
    const groups = new Map<string, T[]>();

    for (const row of rows) {
        const key = keyOf(row);
        groups.set(key, [...(groups.get(key) ?? []), row]);
    }

    return groups;
};

const summarizeGroup = (groupBy: GroupField[], rows: RunRow[]) => {
    const group = Object.fromEntries(groupBy.map((field) => [field, rows[0][field]]));
    const costs = rows.map((row) => withCost(row).costUsd);
    const cleanRuns = rows.filter((row) => row.falseAlarm !== null);
    const verified = sum(rows.map((row) => row.verifiedClaimCount));
    const hallucinated = sum(rows.map((row) => row.hallucinatedClaimCount));

    return {
        ...group,
        runs: rows.length,

        // Fix rate: mean of per-run rates (only runs that had something to fix), plus the pooled rate.
        fixRate: average(rows.map((row) => row.fixRate).filter((rate): rate is number => rate !== null)),
        pooledFixRate: ratio(sum(rows.map((row) => row.fixedIssueCount)), sum(rows.map((row) => row.baselineIssueCount))),
        newIssues: sum(rows.map((row) => row.newIssueCount)),
        // Runs whose component stopped rendering are left out: a blank component reports almost nothing.
        avgRemainingIssues: average(
            rows.filter((row) => row.errorType !== "render_error").map((row) => row.finalIssueCount),
        ),

        // Hallucination rate: pooled over every verifiable "fixed" claim in the group.
        hallucinationRate: ratio(hallucinated, verified + hallucinated),
        claimedFixes: sum(rows.map((row) => row.claimedFixCount)),
        hallucinatedClaims: hallucinated,
        unmatchedClaims: sum(rows.map((row) => row.unmatchedClaimCount)),

        errorRate: ratio(rows.filter((row) => row.errorType !== null).length, rows.length),
        errorBreakdown: {
            render_error: rows.filter((row) => row.errorType === "render_error").length,
            model_error: rows.filter((row) => row.errorType === "model_error").length,
            regression: rows.filter((row) => row.errorType === "regression").length,
        },

        // Only clean components can raise a false alarm.
        falseAlarmRate: ratio(cleanRuns.filter((row) => row.falseAlarm === true).length, cleanRuns.length),
        cleanRuns: cleanRuns.length,

        avgTotalDurationMs: average(rows.map((row) => row.totalDurationMs)),
        avgBaselineScanMs: average(rows.map((row) => row.baselineScanMs)),
        avgModelMs: average(rows.map((row) => row.modelMs)),
        avgApplyMs: average(rows.map((row) => row.applyMs)),
        avgRescanMs: average(rows.map((row) => row.rescanMs)),
        avgIterationsRun: average(rows.map((row) => row.iterationsRun)),

        avgPromptTokens: average(rows.map((row) => row.promptTokens)),
        avgOutputTokens: average(rows.map((row) => row.outputTokens)),
        totalCostUsd: costs.includes(null) ? null : sum(costs as number[]),

        avgAriaAttributesAdded: average(rows.map((row) => row.ariaAttributesAdded)),
        newAriaViolations: sum(rows.map((row) => row.newAriaViolationCount)),
    };
};

export type GroupSummary = ReturnType<typeof summarizeGroup>;

export const getSummary = async (groupBy: GroupField[], filters: RunFilters): Promise<GroupSummary[]> => {
    const rows = await db.select().from(runs).where(buildRunFilter(filters));
    const groups = groupRows(rows, (row) => groupBy.map((field) => String(row[field])).join("|"));

    return [...groups.values()]
        .map((groupedRows) => summarizeGroup(groupBy, groupedRows))
        .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b)));
};

export type IterationSummary = GroupSummary & { iteration: number };

interface IterationEntry {
    iteration: number;
    row: RunRow;
    issues: RunIssueKeys;
}

const scoreEachIteration = async (filters: RunFilters): Promise<IterationEntry[]> => {
    const storedRuns = await db.query.runs.findMany({
        where: buildRunFilter(filters),
        with: {
            iterations: {
                orderBy: [asc(iterations.iteration)],
                with: {
                    findings: { orderBy: [asc(findings.id)] },
                    claims: { orderBy: [asc(claims.id)] },
                },
            },
        },
    });

    const entries: IterationEntry[] = [];

    for (const storedRun of storedRuns) {
        const payload = rebuildPayload(storedRun);
        const { iterations: _iterations, ...runColumns } = storedRun;

        for (let iteration = 0; iteration <= storedRun.maxIterations; iteration++) {
            const { summary, issues } = scoreRun({ ...payload, iterations: payload.iterations.slice(0, iteration) });
            const totalDurationMs = summary.baselineScanMs + summary.modelMs + summary.applyMs + summary.rescanMs;

            entries.push({ iteration, row: { ...runColumns, ...summary, totalDurationMs }, issues });
        }
    }

    return entries;
};

/**
 * The same metrics as getSummary, measured after each iteration (0 = baseline, before any attempt).
 * Each run is re-scored as if it had stopped after k iterations, using the same scoreRun as ingest,
 * so one N=3 run also gives its N=1 and N=2 results. A run that stopped early keeps its final
 * state for the later iterations. Time is the sum of the stages up to k.
 */
export const getMetricsByIteration = async (groupBy: GroupField[], filters: RunFilters): Promise<IterationSummary[]> => {
    const entries = await scoreEachIteration(filters);

    const groups = groupRows(entries, (entry) => {
        return [...groupBy.map((field) => String(entry.row[field])), entry.iteration].join("|");
    });

    return [...groups.values()]
        .map((groupEntries) => {
            return {
                ...summarizeGroup(
                    groupBy,
                    groupEntries.map((entry) => entry.row),
                ),
                iteration: groupEntries[0].iteration,
            };
        })
        .sort((a, b) => {
            const groupOrder = groupBy
                .map((field) => String(a[field as keyof typeof a]).localeCompare(String(b[field as keyof typeof b])))
                .find((order) => order !== 0);

            return groupOrder ?? a.iteration - b.iteration;
        });
};

/**
 * Every run scored after each iteration, one row per run and iteration, with the issue keys it
 * started with, the ones still unresolved, and every issue in the latest scan with its impact. The dashboard aggregates these itself, so any
 * filter or grouping gives the same numbers as the API.
 */
export const getRunIterations = async (filters: RunFilters) => {
    const entries = await scoreEachIteration(filters);

    return entries.map(({ iteration, row, issues }) => {
        const { groundTruth: _groundTruth, ...columns } = row;

        return {
            ...columns,
            iteration,
            baselineIssues: issues.baseline,
            unresolvedIssues: issues.unresolved,
            currentIssues: issues.current,
        };
    });
};

export interface IterationPoint {
    model: string;
    promptType: string;
    iteration: number;
    avgRemainingIssues: number;
    runs: number;
}

/**
 * Average remaining issues after each iteration, per model and prompt type (iteration 0 = baseline).
 * A run that stopped early keeps its last measured value for the remaining iterations, so every
 * point averages over the same runs. Iterations that broke the component are skipped, because a
 * component that doesn't render reports almost no axe violations.
 */
export const getIterationCurve = async (filters: RunFilters): Promise<IterationPoint[]> => {
    const filteredRuns = await db.select().from(runs).where(buildRunFilter(filters));
    if (filteredRuns.length === 0) {
        return [];
    }

    const measured = await db
        .select({ runId: iterations.runId, iteration: iterations.iteration, issueCount: iterations.issueCount })
        .from(iterations)
        .where(
            and(
                inArray(iterations.runId, filteredRuns.map((run) => run.runId)),
                inArray(iterations.outcome, ["baseline", "applied"]),
            ),
        );

    const byRun = groupRows(measured, (row) => row.runId);
    const points: Array<{ model: string; promptType: string; iteration: number; issues: number }> = [];

    for (const run of filteredRuns) {
        const runIterations = (byRun.get(run.runId) ?? []).sort((a, b) => a.iteration - b.iteration);
        let lastIssues: number | null = null;

        for (let iteration = 0; iteration <= run.maxIterations; iteration++) {
            const match = runIterations.find((row) => row.iteration === iteration);
            if (match && match.issueCount !== null) {
                lastIssues = match.issueCount;
            }

            if (lastIssues !== null) {
                points.push({ model: run.model, promptType: run.promptType, iteration, issues: lastIssues });
            }
        }
    }

    const grouped = groupRows(points, (point) => `${point.model}|${point.promptType}|${point.iteration}`);

    return [...grouped.values()]
        .map((group) => {
            return {
                model: group[0].model,
                promptType: group[0].promptType,
                iteration: group[0].iteration,
                avgRemainingIssues: average(group.map((point) => point.issues)) ?? 0,
                runs: group.length,
            };
        })
        .sort((a, b) => a.model.localeCompare(b.model) || a.promptType.localeCompare(b.promptType) || a.iteration - b.iteration);
};

/** Which rules and checks each model leaves behind most often in its final scan. */
export const getUnresolvedIssues = async (filters: RunFilters) => {
    const filteredRuns = await db.select().from(runs).where(buildRunFilter(filters));
    if (filteredRuns.length === 0) {
        return [];
    }

    const finalIterations = await db.query.iterations.findMany({
        where: inArray(
            iterations.runId,
            filteredRuns.map((run) => run.runId),
        ),
        with: { findings: true },
    });

    const lastScanByRun = new Map<string, (typeof finalIterations)[number]>();
    for (const row of finalIterations) {
        const scanned = row.outcome === "baseline" || row.outcome === "applied";
        const current = lastScanByRun.get(row.runId);
        if (scanned && (!current || row.iteration > current.iteration)) {
            lastScanByRun.set(row.runId, row);
        }
    }

    const counts = new Map<string, { model: string; kind: string; name: string; runs: number }>();
    for (const run of filteredRuns) {
        const last = lastScanByRun.get(run.runId);
        const unresolved = (last?.findings ?? []).filter(
            (finding) => finding.kind === "axe" || (finding.kind === "check" && finding.status === "failed"),
        );
        const names = new Set(unresolved.map((finding) => `${finding.kind}|${finding.name}`));

        for (const name of names) {
            const [kind, findingName] = name.split("|");
            const key = `${run.model}|${name}`;
            const entry = counts.get(key) ?? { model: run.model, kind, name: findingName, runs: 0 };
            entry.runs += 1;
            counts.set(key, entry);
        }
    }

    return [...counts.values()].sort((a, b) => b.runs - a.runs);
};

/** Distinct values for building filter dropdowns on the frontend. */
export const getFilterOptions = async () => {
    const rows = await db
        .select({
            model: runs.model,
            promptType: runs.promptType,
            annotationId: runs.annotationId,
            componentType: runs.componentType,
            provider: runs.provider,
            maxIterations: runs.maxIterations,
        })
        .from(runs);

    const distinct = (values: string[]): string[] => {
        return [...new Set(values)].sort();
    };

    return {
        models: distinct(rows.map((row) => row.model)),
        promptTypes: distinct(rows.map((row) => row.promptType)),
        annotationIds: distinct(rows.map((row) => row.annotationId)),
        componentTypes: distinct(rows.map((row) => row.componentType)),
        providers: distinct(rows.map((row) => row.provider)),
        maxIterations: [...new Set(rows.map((row) => row.maxIterations))].sort((a, b) => a - b),
    };
};
