import { HBarChart } from "../components/charts/HBarChart";
import { niceTicks } from "../components/charts/utils";
import { StatCard } from "../components/StatCard";
import { signed } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const AriaCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters);
    const overall = summarize(selected);
    const clean = summarize(selected.filter((row) => row.category === "clean"));
    const byModel = summarizeBy(selected, (row) => row.model).sort((a, b) => (b.summary.avgAria ?? 0) - (a.summary.avgAria ?? 0));
    const values = byModel.map(({ summary }) => summary.avgAria ?? 0);
    const ticks = niceTicks(Math.min(0, ...values), Math.max(1, ...values));

    return (
        <StatCard
            tone="peach"
            label="ARIA added"
            hero={signed(overall.avgAria)}
            unit="per run"
            description={
                <>
                    Net change in aria-* and role attributes {afterIterations(filters.iteration)}
                    {clean.runs > 0 ? `, including ${signed(clean.avgAria)} per run on clean components that needed none` : ""}.{" "}
                    {overall.newAriaRuns} runs introduced a new ARIA rule violation.
                </>
            }
            note={`All components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="aria-added"
            empty={overall.runs === 0 ? NO_RUNS : null}
            table={{
                columns: ["Model", "ARIA added per run", "Runs with a new ARIA violation", "Runs"],
                rows: byModel.map(({ key, summary }) => [modelLabel(key), signed(summary.avgAria), summary.newAriaRuns, summary.runs]),
            }}
        >
            <HBarChart
                tone={TONES.peach}
                domain={[ticks[0], ticks[ticks.length - 1]]}
                ticks={ticks}
                format={(value) => signed(value)}
                tickFormat={(value) => String(value)}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    value: summary.avgAria ?? 0,
                    tip: [
                        { value: signed(summary.avgAria), label: "ARIA attributes per run" },
                        { value: String(summary.newAriaRuns), label: "runs with a new ARIA violation" },
                    ],
                }))}
            />
        </StatCard>
    );
};
