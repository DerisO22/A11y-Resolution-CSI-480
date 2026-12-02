import type { ScanSummary } from "../../types/metrics";
import type { IterationScan } from "../../types/runner";

const toWcagCriteria = (tags: string[]): string[] => {
    return tags
        .filter((tag) => /^wcag\d{3,}$/.test(tag))
        .map((tag) => {
            const digits = tag.slice("wcag".length);
            return `${digits[0]}.${digits[1]}.${digits.slice(2)}`;
        });
};

/** Shrinks a scan to what the server stores. The full axe JSON stays in the results folder. */
export const toScanSummary = (scan: IterationScan): ScanSummary => {
    return {
        durationMs: scan.durationMs,
        states: scan.states.map((state) => {
            return {
                state: state.state,
                status: state.status,
                error: state.error,
                violations: state.violations.map((violation) => {
                    return {
                        ruleId: violation.id,
                        impact: violation.impact ?? null,
                        wcag: toWcagCriteria(violation.tags),
                        help: violation.help,
                        nodeCount: violation.nodes.length,
                        targets: violation.nodes.map((node) => node.target.flat().join(" ")),
                    };
                }),
            };
        }),
        checks: scan.checks.map((check) => {
            return { check: check.check, status: check.status, message: check.message };
        }),
    };
};
