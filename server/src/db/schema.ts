import { relations } from "drizzle-orm";
import {
    boolean,
    doublePrecision,
    index,
    integer,
    jsonb,
    pgTable,
    serial,
    text,
    timestamp,
    uniqueIndex,
} from "drizzle-orm/pg-core";

import type {
    Category,
    ClaimVerification,
    ErrorType,
    FindingKind,
    PromptType,
    StopReason,
    StoredIterationOutcome,
} from "../types/domain.js";

/** One pipeline run: one model, one component, one prompt type. Summary metrics are computed on ingest. */
export const runs = pgTable(
    "runs",
    {
        runId: text("run_id").primaryKey(),
        annotationId: text("annotation_id").notNull(),
        componentType: text("component_type").notNull(),
        category: text("category").$type<Category>().notNull(),
        model: text("model").notNull(),
        modelTag: text("model_tag").notNull(),
        provider: text("provider").notNull(),
        promptType: text("prompt_type").$type<PromptType>().notNull(),
        maxIterations: integer("max_iterations").notNull(),
        iterationsRun: integer("iterations_run").notNull(),
        stopReason: text("stop_reason").$type<StopReason>().notNull(),
        startedAt: timestamp("started_at", { withTimezone: true }).notNull(),
        finishedAt: timestamp("finished_at", { withTimezone: true }).notNull(),

        totalDurationMs: doublePrecision("total_duration_ms").notNull(),
        baselineScanMs: doublePrecision("baseline_scan_ms").notNull(),
        modelMs: doublePrecision("model_ms").notNull(),
        applyMs: doublePrecision("apply_ms").notNull(),
        rescanMs: doublePrecision("rescan_ms").notNull(),

        promptTokens: integer("prompt_tokens").notNull(),
        outputTokens: integer("output_tokens").notNull(),

        baselineIssueCount: integer("baseline_issue_count").notNull(),
        finalIssueCount: integer("final_issue_count").notNull(),
        fixedIssueCount: integer("fixed_issue_count").notNull(),
        newIssueCount: integer("new_issue_count").notNull(),
        newAriaViolationCount: integer("new_aria_violation_count").notNull(),
        regressionCount: integer("regression_count").notNull(),
        fixRate: doublePrecision("fix_rate"),

        claimCount: integer("claim_count").notNull(),
        claimedFixCount: integer("claimed_fix_count").notNull(),
        verifiedClaimCount: integer("verified_claim_count").notNull(),
        hallucinatedClaimCount: integer("hallucinated_claim_count").notNull(),
        unmatchedClaimCount: integer("unmatched_claim_count").notNull(),
        unverifiableClaimCount: integer("unverifiable_claim_count").notNull(),
        hallucinationRate: doublePrecision("hallucination_rate"),

        errorType: text("error_type").$type<ErrorType>(),
        falseAlarm: boolean("false_alarm"),
        ariaAttributesAdded: integer("aria_attributes_added").notNull(),

        groundTruth: jsonb("ground_truth").notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    },
    (table) => [
        index("runs_model_idx").on(table.model),
        index("runs_annotation_idx").on(table.annotationId),
        index("runs_prompt_type_idx").on(table.promptType),
    ],
);

/** Iteration 0 is the baseline scan; 1..N are model attempts. */
export const iterations = pgTable(
    "iterations",
    {
        id: serial("id").primaryKey(),
        runId: text("run_id")
            .notNull()
            .references(() => runs.runId, { onDelete: "cascade" }),
        iteration: integer("iteration").notNull(),
        outcome: text("outcome").$type<StoredIterationOutcome>().notNull(),
        error: text("error"),

        modelMs: doublePrecision("model_ms"),
        applyMs: doublePrecision("apply_ms"),
        scanMs: doublePrecision("scan_ms"),
        promptTokens: integer("prompt_tokens").notNull(),
        outputTokens: integer("output_tokens").notNull(),

        issueCount: integer("issue_count"),
        axeViolationCount: integer("axe_violation_count"),
        failedCheckCount: integer("failed_check_count"),
        unreachedStateCount: integer("unreached_state_count"),
        ariaAttributesAdded: integer("aria_attributes_added"),

        inputCode: text("input_code"),
        outputCode: text("output_code"),
        rawOutput: text("raw_output"),
    },
    (table) => [uniqueIndex("iterations_run_iteration_idx").on(table.runId, table.iteration)],
);

/** Everything a scan reported: state reachability, axe violations per state, and check results. */
export const findings = pgTable(
    "findings",
    {
        id: serial("id").primaryKey(),
        iterationId: integer("iteration_id")
            .notNull()
            .references(() => iterations.id, { onDelete: "cascade" }),
        kind: text("kind").$type<FindingKind>().notNull(),
        name: text("name").notNull(),
        state: text("state"),
        status: text("status").notNull(),
        impact: text("impact"),
        wcag: text("wcag").array().notNull(),
        message: text("message"),
        nodeCount: integer("node_count"),
        targets: text("targets").array(),
    },
    (table) => [index("findings_iteration_idx").on(table.iterationId)],
);

/** What the model said it found and fixed, plus whether the rescan agrees. */
export const claims = pgTable(
    "claims",
    {
        id: serial("id").primaryKey(),
        iterationId: integer("iteration_id")
            .notNull()
            .references(() => iterations.id, { onDelete: "cascade" }),
        description: text("description").notNull(),
        wcag: text("wcag").array().notNull(),
        element: text("element").notNull(),
        status: text("status").notNull(),
        finding: text("finding"),
        verification: text("verification").$type<ClaimVerification>().notNull(),
    },
    (table) => [index("claims_iteration_idx").on(table.iterationId)],
);

export const runsRelations = relations(runs, ({ many }) => ({
    iterations: many(iterations),
}));

export const iterationsRelations = relations(iterations, ({ one, many }) => ({
    run: one(runs, { fields: [iterations.runId], references: [runs.runId] }),
    findings: many(findings),
    claims: many(claims),
}));

export const findingsRelations = relations(findings, ({ one }) => ({
    iteration: one(iterations, { fields: [findings.iterationId], references: [iterations.id] }),
}));

export const claimsRelations = relations(claims, ({ one }) => ({
    iteration: one(iterations, { fields: [claims.iterationId], references: [iterations.id] }),
}));

export type RunRow = typeof runs.$inferSelect;
export type NewRunRow = typeof runs.$inferInsert;
export type NewIterationRow = typeof iterations.$inferInsert;
export type NewFindingRow = typeof findings.$inferInsert;
export type NewClaimRow = typeof claims.$inferInsert;
