import { Agent, fetch } from "undici";

const OLLAMA_URL = process.env.OLLAMA_URL ?? "http://127.0.0.1:11434";

const CONTEXT_TOKENS = 16384;
const MAX_OUTPUT_TOKENS = 8192;
const MODEL_TIMEOUT_MS = 10 * 60 * 1000;

// Ollama sends nothing until a non-streamed answer is finished, so Node's default 5-minute wait is too short.
const ollamaAgent = new Agent({ headersTimeout: 0, bodyTimeout: 0 });

export interface Claim {
    description: string;
    wcag: string[];
    element: string;
    status: "fixed" | "not_fixed";
    finding?: string | null;
}

/**
 * request  Ollama couldn't be reached, rejected the request, or the model tag doesn't exist
 * timeout  the model didn't finish within MODEL_TIMEOUT_MS
 * output   the model answered, but the answer can't be used (cut off, missing tags, bad JSON)
 */
export type ModelErrorKind = "request" | "timeout" | "output";

export interface ModelResult {
    ok: boolean;
    claims: Claim[];
    code: string | null;
    error: string | null;
    errorKind: ModelErrorKind | null;
    raw: string | null;
    promptTokens: number;
    outputTokens: number;
    durationMs: number;
}

interface OllamaChatResponse {
    message: { content: string };
    done_reason?: string;
    prompt_eval_count?: number;
    eval_count?: number;
}

export const promptModel = async (systemPrompt: string, userPrompt: string, model: string): Promise<ModelResult> => {
    const startedAt = performance.now();
    const result: ModelResult = {
        ok: false,
        claims: [],
        code: null,
        error: null,
        errorKind: null,
        raw: null,
        promptTokens: 0,
        outputTokens: 0,
        durationMs: 0,
    };

    let data: OllamaChatResponse;
    try {
        data = await requestCompletion(systemPrompt, userPrompt, model);
    } catch (err) {
        const timedOut = err instanceof Error && err.name === "TimeoutError";
        result.errorKind = timedOut ? "timeout" : "request";
        result.error = timedOut
            ? `The model didn't finish within ${MODEL_TIMEOUT_MS / 60000} minutes.`
            : `Request to Ollama failed: ${err instanceof Error ? err.message : String(err)}`;
        result.durationMs = performance.now() - startedAt;
        return result;
    }

    result.raw = data.message.content;
    result.promptTokens = data.prompt_eval_count ?? 0;
    result.outputTokens = data.eval_count ?? 0;

    try {
        if (data.done_reason === "length") {
            throw new Error(`The output was cut off at the ${MAX_OUTPUT_TOKENS}-token limit.`);
        }

        const parsed = parseModelOutput(result.raw);
        result.claims = parsed.claims;
        result.code = parsed.code;
        result.ok = true;
    } catch (err) {
        result.errorKind = "output";
        result.error = err instanceof Error ? err.message : String(err);
    }

    result.durationMs = performance.now() - startedAt;
    return result;
};

const requestCompletion = async (systemPrompt: string, userPrompt: string, model: string): Promise<OllamaChatResponse> => {
    const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            model,
            stream: false,
            messages: [
                { role: "system", content: systemPrompt },
                { role: "user", content: userPrompt },
            ],
            options: {
                temperature: 0,
                num_ctx: CONTEXT_TOKENS, // Ollama silently drops anything past its small default context
                num_predict: MAX_OUTPUT_TOKENS, // stops a model that gets stuck repeating itself
            },
        }),
        dispatcher: ollamaAgent,
        signal: AbortSignal.timeout(MODEL_TIMEOUT_MS),
    });

    if (!response.ok) {
        throw new Error(`Ollama returned ${response.status}: ${await response.text()}`);
    }

    return (await response.json()) as OllamaChatResponse;
};

const parseModelOutput = (raw: string): { claims: Claim[]; code: string } => {
    // DeepSeek-R1 puts its reasoning in <think>...</think> before the answer
    const answer = raw.replace(/<think>[\s\S]*?<\/think>/g, "");

    const claimsText = extractTag(answer, "claims");
    if (claimsText === null) {
        throw new Error("The response has no <claims> block.");
    }

    const fileText = extractTag(answer, "file");
    if (fileText === null) {
        throw new Error("The response has no <file> block.");
    }

    let parsedClaims;
    try {
        parsedClaims = JSON.parse(stripFences(claimsText));
    } catch {
        throw new Error("The <claims> block is not valid JSON.");
    }

    if (!Array.isArray(parsedClaims?.issues)) {
        throw new Error('The <claims> JSON has no "issues" array.');
    }

    const code = cleanCode(fileText);
    if (code === "") {
        throw new Error("The <file> block is empty.");
    }

    return { claims: parsedClaims.issues, code: `${code}\n` };
};

const extractTag = (text: string, tag: string): string | null => {
    const pattern = new RegExp(`<${tag}>([\\s\\S]*?)</${tag}>`, "g");
    const matches = [...text.matchAll(pattern)];

    if (matches.length === 0) {
        return null;
    }

    return matches[matches.length - 1][1].trim();
};

// Small models sometimes echo the prompt's <source> tags or add code fences inside <file>
const cleanCode = (fileText: string): string => {
    const withoutSourceTags = fileText.trim().replace(/^<source>\s*/, "").replace(/\s*<\/source>$/, "");

    return stripFences(withoutSourceTags);
};

const stripFences = (text: string): string => {
    return text.replace(/^```[\w-]*\s*\n/, "").replace(/\n?```\s*$/, "").trim();
};