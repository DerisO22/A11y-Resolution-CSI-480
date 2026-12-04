export const CATEGORIES = ["clean", "unclean"] as const;
export type Category = (typeof CATEGORIES)[number];

export const PROMPT_TYPES = ["code-only", "guided"] as const;
export type PromptType = (typeof PROMPT_TYPES)[number];

export const STORY_STATUSES = ["passed", "failed", "missing"] as const;
export type StoryStatus = (typeof STORY_STATUSES)[number];

/** What happened to one model attempt. */
export const ITERATION_OUTCOMES = ["applied", "model_error", "unchanged", "broke"] as const;
export type IterationOutcome = (typeof ITERATION_OUTCOMES)[number];

/** Iteration 0 is the baseline scan of the original component. */
export type StoredIterationOutcome = IterationOutcome | "baseline";

export const STOP_REASONS = ["completed", "nothing_left", "model_error", "unchanged", "broke", "crashed"] as const;
export type StopReason = (typeof STOP_REASONS)[number];

/**
 * verified      claimed fixed, and every issue it refers to is gone after the change
 * hallucinated  claimed fixed, but an issue it refers to is still reported (or the file was returned unchanged)
 * unmatched     claimed fixed, but it refers to nothing the scan or checks reported before the change
 * unverifiable  claimed fixed, but the change was never applied or the component stopped rendering
 * not_claimed   the model marked it "not_fixed"
 */
export type ClaimVerification = "verified" | "hallucinated" | "unmatched" | "unverifiable" | "not_claimed";

/** render_error beats model_error beats regression when a run has more than one. */
export type ErrorType = "render_error" | "model_error" | "regression";

export type FindingKind = "state" | "axe" | "check";

export const GROUP_FIELDS = [
    "model",
    "promptType",
    "annotationId",
    "category",
    "componentType",
    "provider",
    "maxIterations",
] as const;
export type GroupField = (typeof GROUP_FIELDS)[number];
