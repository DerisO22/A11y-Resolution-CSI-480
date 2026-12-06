import { HBarChart } from "../components/charts/HBarChart";
import { PERCENT_TICKS, percentTick } from "../components/charts/utils";
import { StatCard } from "../components/StatCard";
import { pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, runsNote, type CardProps } from "./shared";

export const FalseAlarmCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters).filter((row) => row.category === "clean");
    const overall = summarize(selected);
    const byModel = summarizeBy(selected, (row) => row.model).sort(
        (a, b) => (b.summary.falseAlarmRate ?? 0) - (a.summary.falseAlarmRate ?? 0),
    );

    const empty = filters.promptType === "guided" ? "Clean components only get the code-only prompt, so there's nothing to show for guided." : null;

    return (
        <StatCard
            tone="peach"
            label="False alarms"
            hero={pct(overall.falseAlarmRate)}
            description={
                overall.cleanRuns > 0 ? (
                    <>
                        On the clean components, with nothing to fix, models still reported a problem or rewrote the code in {overall.falseAlarms} of{" "}
                        {overall.cleanRuns} runs {afterIterations(filters.iteration)}. {overall.regressions} broke a check that was passing.
                    </>
                ) : (
                    "How often a model reported a problem or rewrote the code on a component that had nothing to fix."
                )
            }
            note={`Clean components · code-only prompt · ${runsNote(overall.runs, byModel.length)}`}
            fileName="false-alarms"
            empty={empty ?? (byModel.length === 0 ? NO_RUNS : null)}
            table={{
                columns: ["Model", "False alarm rate", "False alarms", "Broke a check", "Runs"],
                rows: byModel.map(({ key, summary }) => [
                    modelLabel(key),
                    pct(summary.falseAlarmRate),
                    summary.falseAlarms,
                    summary.regressions,
                    summary.cleanRuns,
                ]),
            }}
        >
            <HBarChart
                tone={TONES.peach}
                domain={[0, 1]}
                ticks={PERCENT_TICKS}
                format={percentTick}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    value: summary.falseAlarmRate ?? 0,
                    tip: [
                        { value: `${summary.falseAlarms} of ${summary.cleanRuns}`, label: "runs raised a false alarm" },
                        { value: String(summary.regressions), label: "broke a passing check" },
                    ],
                }))}
            />
        </StatCard>
    );
};
