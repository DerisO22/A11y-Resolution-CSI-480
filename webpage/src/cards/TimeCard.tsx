import { niceTicks } from "../components/charts/utils";
import { StackedBars } from "../components/charts/StackedBars";
import { StatCard, Swatch } from "../components/StatCard";
import { minutes, pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const TimeCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.sage;
    const selected = selectRows(rows, filters);
    const overall = summarize(selected);
    const byModel = summarizeBy(selected, (row) => row.model).sort((a, b) => (a.summary.avgTotalMs ?? 0) - (b.summary.avgTotalMs ?? 0));
    const modelShare = overall.avgTotalMs ? (overall.avgModelMs ?? 0) / overall.avgTotalMs : null;
    const ticks = niceTicks(0, Math.max(1, ...byModel.map(({ summary }) => ((summary.avgModelMs ?? 0) + (summary.avgScanMs ?? 0)) / 60000)));

    return (
        <StatCard
            tone="sage"
            label="Time per run"
            hero={minutes(overall.avgTotalMs)}
            unit="min"
            description={
                <>
                    Average wall-clock time for a run with up to {filters.iteration} {filters.iteration === 1 ? "iteration" : "iterations"}.{" "}
                    {pct(modelShare)} of it was the model generating; the rest was Storybook scanning and writing the file.
                </>
            }
            note={`All components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="time-per-run"
            empty={overall.runs === 0 ? NO_RUNS : null}
            legend={[
                { label: "Model generating", swatch: <Swatch color={tone.strong} /> },
                { label: "Scanning and applying", swatch: <Swatch color={tone.mid} /> },
            ]}
            table={{
                columns: ["Model", "Total (min)", "Model (min)", "Scans (min)", "Runs"],
                rows: byModel.map(({ key, summary }) => [
                    modelLabel(key),
                    minutes(summary.avgTotalMs),
                    minutes(summary.avgModelMs),
                    minutes(summary.avgScanMs),
                    summary.runs,
                ]),
            }}
        >
            <StackedBars
                tone={tone}
                domain={[0, ticks[ticks.length - 1]]}
                ticks={ticks}
                format={(value) => `${value}m`}
                segments={[
                    { key: "model", label: "Model generating", color: tone.strong },
                    { key: "scan", label: "Scanning and applying", color: tone.mid },
                ]}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    model: (summary.avgModelMs ?? 0) / 60000,
                    scan: (summary.avgScanMs ?? 0) / 60000,
                    tip: [
                        { value: `${minutes(summary.avgTotalMs)} min`, label: "total per run" },
                        { value: `${minutes(summary.avgModelMs)} min`, label: "model generating", key: <Swatch color={tone.strong} /> },
                        { value: `${minutes(summary.avgScanMs)} min`, label: "scanning and applying", key: <Swatch color={tone.mid} /> },
                    ],
                }))}
            />
        </StatCard>
    );
};
