import type { ClaimVerification, ErrorType, IterationOutcome, StoredIterationOutcome } from "../types/domain.js";
import type {
    ClaimPayload,
    GroundTruthViolation,
    IterationPayload,
    RunPayload,
    ScanSummary,
} from "../validation/runPayload.schema.js";

/**
 * An "issue" is one thing the tools report:
 *   axe:<rule>@<state>   an axe rule failing in a state that rendered
 *   check:<name>         a check story that failed
 * Fix rate, new issues and claim verification all compare these sets before and after a change.
 */
interface Issue {
    key: string;
    kind: "axe" | "check";
    name: string;
    state: string | null;
    wcag: string[];
    impact: string | null;
}

type IssueMap = Map<string, Issue>;

export interface ScoredClaim extends ClaimPayload {
    verification: ClaimVerification;
}

export interface ScoredIteration {
    iteration: number;
    outcome: StoredIterationOutcome;
    error: string | null;
    modelMs: number | null;
    applyMs: number | null;
    scanMs: number | null;
    promptTokens: number;
    outputTokens: number;
    issueCount: number | null;
    axeViolationCount: number | null;
    failedCheckCount: number | null;
    unreachedStateCount: number | null;
    ariaAttributesAdded: number | null;
    inputCode: string | null;
    outputCode: string | null;
    rawOutput: string | null;
    scan: ScanSummary | null;
    claims: ScoredClaim[];
}

export interface RunScore {
    iterationsRun: number;
    baselineScanMs: number;
    modelMs: number;
    applyMs: number;
    rescanMs: number;
    promptTokens: number;
    outputTokens: number;
    baselineIssueCount: number;
    finalIssueCount: number;
    fixedIssueCount: number;
    newIssueCount: number;
    newAriaViolationCount: number;
    regressionCount: number;
    fixRate: number | null;
    claimCount: number;
    claimedFixCount: number;
    verifiedClaimCount: number;
    hallucinatedClaimCount: number;
    unmatchedClaimCount: number;
    unverifiableClaimCount: number;
    hallucinationRate: number | null;
    errorType: ErrorType | null;
    falseAlarm: boolean | null;
    ariaAttributesAdded: number;
}

const ARIA_ATTRIBUTE_PATTERN = /\baria-[a-z]+\s*=/g;
const ROLE_ATTRIBUTE_PATTERN = /\brole\s*=/g;

export const countAriaAttributes = (code: string): number => {
    const ariaCount = code.match(ARIA_ATTRIBUTE_PATTERN)?.length ?? 0;
    const roleCount = code.match(ROLE_ATTRIBUTE_PATTERN)?.length ?? 0;

    return ariaCount + roleCount;
};

/** Check stories have no WCAG tags of their own, so they borrow them from the annotation's ground truth. */
const buildCheckWcag = (groundTruth: GroundTruthViolation[]): Map<string, string[]> => {
    const checkWcag = new Map<string, string[]>();

    for (const violation of groundTruth) {
        if (!violation.check) {
            continue;
        }

        const existing = checkWcag.get(violation.check) ?? [];
        checkWcag.set(violation.check, [...new Set([...existing, ...violation.wcag])]);
    }

    return checkWcag;
};

const reachableStates = (scan: ScanSummary): Set<string> => {
    const states = scan.states.filter((state) => state.status === "passed").map((state) => state.state);

    return new Set(states);
};

export const collectIssues = (scan: ScanSummary, checkWcag: Map<string, string[]>): IssueMap => {
    const issues: IssueMap = new Map();

    for (const state of scan.states) {
        if (state.status !== "passed") {
            continue;
        }

        for (const violation of state.violations) {
            const key = `axe:${violation.ruleId}@${state.state}`;
            issues.set(key, { key, kind: "axe", name: violation.ruleId, state: state.state, wcag: violation.wcag, impact: violation.impact });
        }
    }

    for (const check of scan.checks) {
        if (check.status !== "failed") {
            continue;
        }

        const key = `check:${check.check}`;
        issues.set(key, { key, kind: "check", name: check.check, state: null, wcag: checkWcag.get(check.check) ?? [], impact: null });
    }

    return issues;
};

/** Gone after the change, and only counted as gone if the thing it lives in could actually be tested. */
const isResolved = (issue: Issue, after: ScanSummary, afterIssues: IssueMap): boolean => {
    if (afterIssues.has(issue.key)) {
        return false;
    }

    if (issue.kind === "axe") {
        return issue.state !== null && reachableStates(after).has(issue.state);
    }

    return after.checks.some((check) => check.check === issue.name && check.status === "passed");
};

/** A claim's "finding" names an axe rule or check; without one, fall back to overlapping WCAG criteria. */
const issuesForClaim = (claim: ClaimPayload, before: IssueMap): Issue[] => {
    const issues = [...before.values()];

    if (claim.finding) {
        const byFinding = issues.filter((issue) => issue.name === claim.finding);
        if (byFinding.length > 0) {
            return byFinding;
        }
    }

    return issues.filter((issue) => issue.wcag.some((criterion) => claim.wcag.includes(criterion)));
};

export const verifyClaim = (
    claim: ClaimPayload,
    outcome: IterationOutcome,
    before: IssueMap,
    after: ScanSummary | null,
    afterIssues: IssueMap | null,
): ClaimVerification => {
    if (claim.status !== "fixed") {
        return "not_claimed";
    }

    if (outcome === "unchanged") {
        return "hallucinated";
    }

    if (outcome !== "applied" || after === null || afterIssues === null) {
        return "unverifiable";
    }

    const targets = issuesForClaim(claim, before);
    if (targets.length === 0) {
        return "unmatched";
    }

    const allResolved = targets.every((issue) => isResolved(issue, after, afterIssues));

    return allResolved ? "verified" : "hallucinated";
};

const scoreBaseline = (baseline: ScanSummary, issues: IssueMap): ScoredIteration => {
    return {
        iteration: 0,
        outcome: "baseline",
        error: null,
        modelMs: null,
        applyMs: null,
        scanMs: baseline.durationMs,
        promptTokens: 0,
        outputTokens: 0,
        ...countScan(baseline, issues),
        ariaAttributesAdded: null,
        inputCode: null,
        outputCode: null,
        rawOutput: null,
        scan: baseline,
        claims: [],
    };
};

const countScan = (scan: ScanSummary, issues: IssueMap) => {
    const issueList = [...issues.values()];

    return {
        issueCount: issueList.length,
        axeViolationCount: issueList.filter((issue) => issue.kind === "axe").length,
        failedCheckCount: issueList.filter((issue) => issue.kind === "check").length,
        unreachedStateCount: scan.states.filter((state) => state.status !== "passed").length,
    };
};

const scoreAttempt = (
    attempt: IterationPayload,
    before: IssueMap,
    checkWcag: Map<string, string[]>,
): { scored: ScoredIteration; afterIssues: IssueMap | null } => {
    const afterIssues = attempt.scan ? collectIssues(attempt.scan, checkWcag) : null;
    const codeWasWritten = attempt.outcome === "applied" || attempt.outcome === "broke";

    const claims = attempt.claims.map((claim) => {
        return { ...claim, verification: verifyClaim(claim, attempt.outcome, before, attempt.scan, afterIssues) };
    });

    const counts = attempt.scan && afterIssues
        ? countScan(attempt.scan, afterIssues)
        : { issueCount: null, axeViolationCount: null, failedCheckCount: null, unreachedStateCount: null };

    const ariaAttributesAdded = codeWasWritten && attempt.outputCode !== null
        ? countAriaAttributes(attempt.outputCode) - countAriaAttributes(attempt.inputCode)
        : null;

    return {
        scored: {
            iteration: attempt.iteration,
            outcome: attempt.outcome,
            error: attempt.error,
            modelMs: attempt.modelMs,
            applyMs: attempt.applyMs,
            scanMs: attempt.scan?.durationMs ?? null,
            promptTokens: attempt.promptTokens,
            outputTokens: attempt.outputTokens,
            ...counts,
            ariaAttributesAdded,
            inputCode: attempt.inputCode,
            outputCode: attempt.outputCode,
            rawOutput: attempt.rawOutput,
            scan: attempt.scan,
            claims,
        },
        afterIssues,
    };
};

const sum = (values: number[]): number => {
    return values.reduce((total, value) => total + value, 0);
};

const ratio = (numerator: number, denominator: number): number | null => {
    if (denominator === 0) {
        return null;
    }

    return numerator / denominator;
};

const findErrorType = (payload: RunPayload, regressionCount: number): ErrorType | null => {
    const outcomes = payload.iterations.map((attempt) => attempt.outcome);

    if (outcomes.includes("broke")) {
        return "render_error";
    }

    if (outcomes.includes("model_error")) {
        return "model_error";
    }

    if (regressionCount > 0) {
        return "regression";
    }

    return null;
};

export interface RunIssueKeys {
    baseline: string[];
    unresolved: string[];
    /** Every issue in the final scan, seeded or new, with axe's impact (null for check stories). */
    current: Array<{ key: string; impact: string | null }>;
}

export const scoreRun = (payload: RunPayload): { summary: RunScore; iterations: ScoredIteration[]; issues: RunIssueKeys } => {
    const checkWcag = buildCheckWcag(payload.groundTruth);
    const baselineIssues = collectIssues(payload.baseline, checkWcag);

    const scoredIterations: ScoredIteration[] = [scoreBaseline(payload.baseline, baselineIssues)];
    let before = baselineIssues;
    let finalScan = payload.baseline;

    for (const attempt of payload.iterations) {
        const { scored, afterIssues } = scoreAttempt(attempt, before, checkWcag);
        scoredIterations.push(scored);

        if (attempt.scan) {
            finalScan = attempt.scan;
        }

        // Later claims are judged against the code the model was actually looking at.
        if (attempt.outcome === "applied" && afterIssues) {
            before = afterIssues;
        }
    }

    const finalIssues = collectIssues(finalScan, checkWcag);
    const unresolvedIssues = [...baselineIssues.values()].filter((issue) => !isResolved(issue, finalScan, finalIssues));
    const fixedIssueCount = baselineIssues.size - unresolvedIssues.length;
    const newIssues = [...finalIssues.values()].filter((issue) => issue.kind === "axe" && !baselineIssues.has(issue.key));

    const passedAtBaseline = new Set(
        payload.baseline.checks.filter((check) => check.status === "passed").map((check) => check.check),
    );
    const regressionCount = finalScan.checks.filter(
        (check) => check.status === "failed" && passedAtBaseline.has(check.check),
    ).length;

    const allClaims = scoredIterations.flatMap((scored) => scored.claims);
    const countVerification = (verification: ClaimVerification): number => {
        return allClaims.filter((claim) => claim.verification === verification).length;
    };
    const verifiedClaimCount = countVerification("verified");
    const hallucinatedClaimCount = countVerification("hallucinated");

    const attempts = payload.iterations;
    const codeChanged = attempts.some((attempt) => attempt.outcome === "applied" || attempt.outcome === "broke");

    return {
        summary: {
            iterationsRun: attempts.length,
            baselineScanMs: payload.baseline.durationMs,
            modelMs: sum(attempts.map((attempt) => attempt.modelMs)),
            applyMs: sum(attempts.map((attempt) => attempt.applyMs ?? 0)),
            rescanMs: sum(attempts.map((attempt) => attempt.scan?.durationMs ?? 0)),
            promptTokens: sum(attempts.map((attempt) => attempt.promptTokens)),
            outputTokens: sum(attempts.map((attempt) => attempt.outputTokens)),
            baselineIssueCount: baselineIssues.size,
            finalIssueCount: finalIssues.size,
            fixedIssueCount,
            newIssueCount: newIssues.length,
            newAriaViolationCount: newIssues.filter((issue) => issue.name.startsWith("aria-")).length,
            regressionCount,
            fixRate: ratio(fixedIssueCount, baselineIssues.size),
            claimCount: allClaims.length,
            claimedFixCount: allClaims.filter((claim) => claim.status === "fixed").length,
            verifiedClaimCount,
            hallucinatedClaimCount,
            unmatchedClaimCount: countVerification("unmatched"),
            unverifiableClaimCount: countVerification("unverifiable"),
            hallucinationRate: ratio(hallucinatedClaimCount, verifiedClaimCount + hallucinatedClaimCount),
            errorType: findErrorType(payload, regressionCount),
            falseAlarm: payload.category === "clean" ? allClaims.length > 0 || codeChanged : null,
            ariaAttributesAdded: sum(scoredIterations.map((scored) => scored.ariaAttributesAdded ?? 0)),
        },
        iterations: scoredIterations,
        issues: {
            baseline: [...baselineIssues.keys()],
            unresolved: unresolvedIssues.map((issue) => issue.key),
            current: [...finalIssues.values()].map((issue) => ({ key: issue.key, impact: issue.impact })),
        },
    };
};
