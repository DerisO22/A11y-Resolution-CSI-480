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
