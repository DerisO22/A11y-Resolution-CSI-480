import { SEVERITY } from "../config";
import type { RunIterationRow } from "../types";

export const SEVERITY_LEVELS = [...SEVERITY.levels.map(({ name, color }) => ({ name, color })), SEVERITY.broken];

const issueWeight = (issue: { key: string; impact: string | null }): number => {
    const impact = issue.key.startsWith("check:") ? SEVERITY.checkImpact : (issue.impact ?? "moderate");
    return SEVERITY.weights[impact] ?? SEVERITY.weights.moderate;
};

export const hasSeverityData = (rows: RunIterationRow[]): boolean => {
    return rows.length > 0 && rows.every((row) => Array.isArray(row.currentIssues));
};

export const severityScore = (row: RunIterationRow): number => {
    return (row.currentIssues ?? []).reduce((total, issue) => total + issueWeight(issue), 0);
};

/** A component that stopped rendering can't be scored, so it gets its own level. */
export const severityLevel = (row: RunIterationRow): string => {
    if (row.errorType === "render_error") {
        return SEVERITY.broken.name;
    }

    const score = severityScore(row);
    return (SEVERITY.levels.find((level) => score <= level.maxScore) ?? SEVERITY.levels[SEVERITY.levels.length - 1]).name;
};

/** Lower is better; "Didn't render" ranks below the worst level. */
export const severityRank = (level: string): number => {
    return SEVERITY_LEVELS.findIndex((entry) => entry.name === level);
};

export const countLevels = (rows: RunIterationRow[]): Record<string, number> => {
    const counts = Object.fromEntries(SEVERITY_LEVELS.map(({ name }) => [name, 0]));

    for (const row of rows) {
        counts[severityLevel(row)] += 1;
    }

    return counts;
};

export const describeThresholds = (): string => {
    const weights = Object.entries(SEVERITY.weights)
        .map(([impact, weight]) => `${weight} (${impact})`)
        .join(", ");
    let previous = -1;
    const bands = SEVERITY.levels
        .map((level) => {
            const band =
                level.maxScore === previous + 1 || level.maxScore === 0
                    ? `${level.maxScore} ${level.name}`
                    : Number.isFinite(level.maxScore)
                      ? `${previous + 1}–${level.maxScore} ${level.name}`
                      : `${previous + 1}+ ${level.name}`;
            previous = level.maxScore;
            return band;
        })
        .join(", ");

    return `Each issue still in the latest scan scores ${weights} by its axe impact; a failing check story scores as ${SEVERITY.checkImpact}. Total: ${bands}.`;
};
