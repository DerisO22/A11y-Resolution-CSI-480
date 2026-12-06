import { niceTicks } from "../components/charts/utils";
import { StackedBars } from "../components/charts/StackedBars";
import { StatCard, Swatch } from "../components/StatCard";
import { compact } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const TokensCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.lavender;
    const selected = selectRows(rows, filters);
    const overall = summarize(selected);
    const byModel = summarizeBy(selected, (row) => row.model).sort(
        (a, b) => (a.summary.avgOutputTokens ?? 0) + (a.summary.avgPromptTokens ?? 0) - ((b.summary.avgOutputTokens ?? 0) + (b.summary.avgPromptTokens ?? 0)),
    );
    const allLocal = selected.length > 0 && selected.every((row) => row.provider === "ollama");
    const ticks = niceTicks(0, Math.max(1, ...byModel.map(({ summary }) => (summary.avgOutputTokens ?? 0) + (summary.avgPromptTokens ?? 0))));

    return (
        <StatCard
            tone="lavender"
            label="Tokens per run"
            hero={compact(overall.avgOutputTokens)}
            unit="out"
            description={
                <>
                    Models wrote {compact(overall.avgOutputTokens)} tokens per run on average and read {compact(overall.avgPromptTokens)}, summed over
                    up to {filters.iteration} {filters.iteration === 1 ? "iteration" : "iterations"}.
                    {allLocal ? " Every model ran locally through Ollama, so there was no API cost." : ""}
                </>
            }
            note={`All components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="tokens-per-run"
            empty={overall.runs === 0 ? NO_RUNS : null}
            legend={[
                { label: "Output tokens", swatch: <Swatch color={tone.strong} /> },
                { label: "Prompt tokens", swatch: <Swatch color={tone.mid} /> },
            ]}
            table={{
                columns: ["Model", "Output", "Prompt", "Runs"],
                rows: byModel.map(({ key, summary }) => [
                    modelLabel(key),
                    Math.round(summary.avgOutputTokens ?? 0),
                    Math.round(summary.avgPromptTokens ?? 0),
                    summary.runs,
                ]),
            }}
        >
            <StackedBars
                tone={tone}
                domain={[0, ticks[ticks.length - 1]]}
                ticks={ticks}
                format={compact}
                segments={[
                    { key: "output", label: "Output tokens", color: tone.strong },
                    { key: "prompt", label: "Prompt tokens", color: tone.mid },
                ]}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    output: summary.avgOutputTokens ?? 0,
                    prompt: summary.avgPromptTokens ?? 0,
                    tip: [
                        { value: compact(summary.avgOutputTokens), label: "output tokens", key: <Swatch color={tone.strong} /> },
                        { value: compact(summary.avgPromptTokens), label: "prompt tokens", key: <Swatch color={tone.mid} /> },
                    ],
                }))}
            />
        </StatCard>
    );
};
