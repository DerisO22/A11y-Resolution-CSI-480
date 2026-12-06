import { LabeledScatter } from "../components/charts/LabeledScatter";
import { StatCard } from "../components/StatCard";
import { minutes, pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const EfficiencyCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters).filter((row) => row.category === "unclean");
    const byModel = summarizeBy(selected, (row) => row.model)
        .filter(({ summary }) => summary.fixRate !== null && summary.avgTotalMs)
        .map(({ key, summary }) => {
            const runMinutes = (summary.avgTotalMs ?? 0) / 60000;
            return { model: key, summary, runMinutes, perMinute: ((summary.fixRate ?? 0) * 100) / runMinutes };
        })
        .sort((a, b) => b.perMinute - a.perMinute);
    const best = byModel[0];

    return (
        <StatCard
            tone="peach"
            label="Speed vs. quality"
            hero={best ? best.perMinute.toFixed(1) : "—"}
            unit="pts/min"
            description={
                best ? (
                    <>
                        {modelLabel(best.model)} got the most done per minute: {pct(best.summary.fixRate)} of issues fixed in{" "}
                        {minutes(best.summary.avgTotalMs)} min per run. Up and to the left is better.
                    </>
                ) : (
                    "Fix rate against average run time for each model."
                )
            }
            note={`Unclean components · ${promptNote(filters)} · ${runsNote(selected.length, byModel.length)}`}
            fileName="speed-vs-quality"
            empty={byModel.length === 0 ? NO_RUNS : null}
            table={{
                columns: ["Model", "Fix rate", "Minutes per run", "Fix points per minute"],
                rows: byModel.map(({ model, summary, perMinute }) => [modelLabel(model), pct(summary.fixRate), minutes(summary.avgTotalMs), perMinute.toFixed(1)]),
            }}
        >
            <LabeledScatter
                tone={TONES.peach}
                xLabel="Minutes per run"
                xFormat={(value) => String(Math.round(value))}
                data={byModel.map(({ model, summary, runMinutes, perMinute }) => ({
                    label: modelLabel(model),
                    x: runMinutes,
                    y: summary.fixRate ?? 0,
                    tip: [
                        { value: pct(summary.fixRate), label: "fixed" },
                        { value: `${minutes(summary.avgTotalMs)} min`, label: "per run" },
                        { value: perMinute.toFixed(1), label: "fix points per minute" },
                    ],
                }))}
            />
        </StatCard>
    );
};
