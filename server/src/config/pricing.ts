interface Pricing {
    inputPerMillion: number;
    outputPerMillion: number;
}

/**
 * USD per million tokens, keyed by the exact model tag you pass to the API.
 * Fill these in from each provider's pricing page when you run, and record the date in your paper.
 * Cost is calculated when data is read, so editing this updates every stored run.
 */
export const API_PRICING: Record<string, Pricing> = {
    // "gpt-model-tag": { inputPerMillion: 0, outputPerMillion: 0 },
    // "claude-model-tag": { inputPerMillion: 0, outputPerMillion: 0 },
};

const LOCAL_PROVIDERS = new Set(["ollama"]);

/** 0 for local models, null when an API model has no pricing entry yet. */
export const calculateCostUsd = (
    provider: string,
    modelTag: string,
    promptTokens: number,
    outputTokens: number,
): number | null => {
    if (LOCAL_PROVIDERS.has(provider)) {
        return 0;
    }

    const pricing = API_PRICING[modelTag];
    if (!pricing) {
        return null;
    }

    return (promptTokens * pricing.inputPerMillion + outputTokens * pricing.outputPerMillion) / 1_000_000;
};
