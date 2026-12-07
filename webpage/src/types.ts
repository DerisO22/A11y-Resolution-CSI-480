export type PromptType = "code-only" | "guided";
export type Category = "clean" | "unclean";
export type ErrorType = "render_error" | "model_error" | "regression";

/** One run scored after one iteration, as written to run-iterations.json by the server's export. */
export interface RunIterationRow {
    runId: string;
    annotationId: string;
    componentType: string;
    category: Category;
    model: string;
    modelTag: string;
    provider: string;
    promptType: PromptType;
    maxIterations: number;
    iteration: number;
    stopReason: string;
    startedAt: string;
    finishedAt: string;

    totalDurationMs: number;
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

    baselineIssues: string[];
    unresolvedIssues: string[];
    /** Missing in exports made before severity was added. */
    currentIssues?: Array<{ key: string; impact: string | null }>;
}

export type IterationChoice = 1 | 2 | 3;
export type PromptChoice = "all" | PromptType;

export interface Filters {
    iteration: IterationChoice;
    promptType: PromptChoice;
}

export interface TableData {
    columns: string[];
    rows: Array<Array<string | number>>;
}
