/** Every run uses this many iterations; iteration k of an N=3 run is the same as a separate N=k run at temperature 0. */
export const DEFAULT_ITERATIONS = 3;

/** Short names you can pass to --model. Full Ollama tags (e.g. "qwen3.5:9b") work as-is. */
export const OLLAMA_MODELS: Record<string, string> = {
    deepseek: "deepseek-r1:8b",
    llama: "llama3.1:8b",
};

export const resolveModelTag = (model: string): string => {
    return OLLAMA_MODELS[model] ?? model;
};
