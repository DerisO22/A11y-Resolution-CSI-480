import type { Filters, RunIterationRow } from "../types";
import { issueGroupKey } from "./labels";

/**
 * The same definitions as the server's summaries, so numbers here match the API:
 * fix rate is the mean of per-run rates (runs with something to fix), hallucination rate is
 * pooled over every checkable "fixed" claim, false alarms only count clean components.
 */

const sum = (values: number[]): number => {
    return values.reduce((total, value) => total + value, 0);
};

export const mean = (values: number[]): number | null => {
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

interface SelectOptions {
    ignoreIteration?: boolean;
    ignorePrompt?: boolean;
}

export const selectRows = (rows: RunIterationRow[], filters: Filters, options: SelectOptions = {}): RunIterationRow[] => {
    return rows.filter((row) => {
        const iterationMatches = options.ignoreIteration || row.iteration === filters.iteration;
        const promptMatches = options.ignorePrompt || filters.promptType === "all" || row.promptType === filters.promptType;

        return iterationMatches && promptMatches;
    });
};

export const summarize = (rows: RunIterationRow[]) => {
    const fixRates = rows.map((row) => row.fixRate).filter((rate): rate is number => rate !== null);
    const verified = sum(rows.map((row) => row.verifiedClaimCount));
    const hallucinated = sum(rows.map((row) => row.hallucinatedClaimCount));
    const cleanRows = rows.filter((row) => row.falseAlarm !== null);
    const errorRows = rows.filter((row) => row.errorType !== null);

    return {
        runs: rows.length,
        fixRate: mean(fixRates),
        fixRuns: fixRates.length,
        verified,
        hallucinated,
        unmatched: sum(rows.map((row) => row.unmatchedClaimCount)),
        hallucinationRate: ratio(hallucinated, verified + hallucinated),
        errorRuns: errorRows.length,
        errorRate: ratio(errorRows.length, rows.length),
        renderErrors: rows.filter((row) => row.errorType === "render_error").length,
        modelErrors: rows.filter((row) => row.errorType === "model_error").length,
        regressions: rows.filter((row) => row.errorType === "regression").length,
        cleanRuns: cleanRows.length,
        falseAlarms: cleanRows.filter((row) => row.falseAlarm === true).length,
        falseAlarmRate: ratio(cleanRows.filter((row) => row.falseAlarm === true).length, cleanRows.length),
        avgTotalMs: mean(rows.map((row) => row.totalDurationMs)),
        avgModelMs: mean(rows.map((row) => row.modelMs)),
        avgScanMs: mean(rows.map((row) => row.baselineScanMs + row.rescanMs + row.applyMs)),
        avgPromptTokens: mean(rows.map((row) => row.promptTokens)),
        avgOutputTokens: mean(rows.map((row) => row.outputTokens)),
        avgAria: mean(rows.map((row) => row.ariaAttributesAdded)),
        newAriaRuns: rows.filter((row) => row.newAriaViolationCount > 0).length,
    };
};

export type Summary = ReturnType<typeof summarize>;

export const groupBy = <K extends string>(rows: RunIterationRow[], keyOf: (row: RunIterationRow) => K): Map<K, RunIterationRow[]> => {
    const groups = new Map<K, RunIterationRow[]>();

    for (const row of rows) {
        const key = keyOf(row);
        groups.set(key, [...(groups.get(key) ?? []), row]);
    }

    return groups;
};

export const summarizeBy = <K extends string>(
    rows: RunIterationRow[],
    keyOf: (row: RunIterationRow) => K,
): Array<{ key: K; summary: Summary }> => {
    return [...groupBy(rows, keyOf)].map(([key, groupRows]) => {
        return { key, summary: summarize(groupRows) };
    });
};

export interface IssueResolution {
    annotationId: string;
    kind: string;
    name: string;
    present: number;
    fixed: number;
    rate: number;
}

/** For each seeded issue: in how many runs it was present at the start, and how often it was resolved. */
export const issueResolution = (rows: RunIterationRow[]): IssueResolution[] => {
    const issues = new Map<string, IssueResolution>();

    for (const row of rows) {
        const startedWith = new Map(row.baselineIssues.map((key) => [JSON.stringify(issueGroupKey(key)), issueGroupKey(key)]));
        const unresolved = new Set(row.unresolvedIssues.map((key) => JSON.stringify(issueGroupKey(key))));

        for (const [groupKey, { kind, name }] of startedWith) {
            const id = `${row.annotationId}|${groupKey}`;
            const entry = issues.get(id) ?? { annotationId: row.annotationId, kind, name, present: 0, fixed: 0, rate: 0 };
            entry.present += 1;
            entry.fixed += unresolved.has(groupKey) ? 0 : 1;
            issues.set(id, entry);
        }
    }

    return [...issues.values()].map((entry) => {
        return { ...entry, rate: entry.fixed / entry.present };
    });
};

export const distinct = (values: string[]): string[] => {
    return [...new Set(values)].sort((a, b) => a.localeCompare(b));
};
