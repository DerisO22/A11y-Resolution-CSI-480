export const SITE = {
    title: "Can small local models fix accessibility bugs?",
    subtitle:
        "CSI-480 · Local LLMs through Ollama fixing seeded accessibility issues in React components, scored by axe and Storybook interaction checks.",
};

/** Only runs made with this many iterations are shown. Leftover N=1 or N=2 runs are ignored. */
export const TARGET_ITERATIONS = 3;

/** Optional display names. Anything not listed is derived from its id. */
export const COMPONENT_LABELS: Record<string, string> = {
    // "forms-login-form-unclean": "Login form",
};

export const MODEL_LABELS: Record<string, string> = {
    // "qwen2.5-coder:14b": "Qwen 2.5 Coder 14B",
};

/**
 * Severity of a run at each pass, from the issues still in its latest scan.
 * Each issue scores by its axe impact; check stories have no axe impact and score as `checkImpact`.
 * A run's level is the first one whose maxScore covers its total. Colours were checked with the
 * dataviz validator (red levels as an ordinal ramp on white).
 */
export const SEVERITY = {
    weights: { critical: 4, serious: 3, moderate: 2, minor: 1 } as Record<string, number>,
    checkImpact: "serious",
    levels: [
        { name: "Clean", maxScore: 0, color: "#0aac23" },
        { name: "Low", maxScore: 4, color: "#ef9a7e" },
        { name: "Medium", maxScore: 9, color: "#dd5f3f" },
        { name: "High", maxScore: 14, color: "#b02e1c" },
        { name: "Critical", maxScore: Infinity, color: "#6e140d" },
    ],
    broken: { name: "Didn't render", color: "#a6a6a6" },
};
