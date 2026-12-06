import { HBarChart } from "../components/charts/HBarChart";
import { PERCENT_TICKS, percentTick } from "../components/charts/utils";
import { StatCard } from "../components/StatCard";
import { pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const FixRateCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters).filter((row) => row.category === "unclean");
    const overall = summarize(selected);
    const byModel = summarizeBy(selected, (row) => row.model)
        .filter(({ summary }) => summary.fixRate !== null)
        .sort((a, b) => (b.summary.fixRate ?? 0) - (a.summary.fixRate ?? 0));
    const best = byModel[0];

    return (
        <StatCard
            tone="sage"
            label="Fix rate"
            hero={pct(overall.fixRate)}
            description={
                best ? (
                    <>
                        Share of the seeded issues in the unclean components that were gone {afterIterations(filters.iteration)}.{" "}
                        {modelLabel(best.key)} fixed the most, at {pct(best.summary.fixRate)}.
                    </>
                ) : (
                    "Share of the seeded issues in the unclean components that were gone at the end of a run."
                )
            }
            note={`Unclean components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="fix-rate"
            empty={byModel.length === 0 ? NO_RUNS : null}
            table={{
                columns: ["Model", "Fix rate", "Runs"],
                rows: byModel.map(({ key, summary }) => [modelLabel(key), pct(summary.fixRate), summary.fixRuns]),
            }}
        >
            <HBarChart
                tone={TONES.sage}
                domain={[0, 1]}
                ticks={PERCENT_TICKS}
                format={percentTick}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    value: summary.fixRate ?? 0,
                    tip: [
                        { value: pct(summary.fixRate), label: "of seeded issues fixed" },
                        { value: String(summary.fixRuns), label: summary.fixRuns === 1 ? "run" : "runs" },
                    ],
                }))}
            />
        </StatCard>
    );
};
