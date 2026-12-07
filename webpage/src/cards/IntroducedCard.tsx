import { StackedBars } from "../components/charts/StackedBars";
import { niceTicks } from "../components/charts/utils";
import { StatCard, Swatch } from "../components/StatCard";
import { plural, signed } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { groupBy, mean, selectRows } from "../lib/metrics";
import { TONES } from "../lib/tones";
import type { RunIterationRow } from "../types";
import { afterIterations, NO_RUNS, promptNote, type CardProps } from "./shared";

const introduced = (row: RunIterationRow): number => {
    return row.newIssueCount + row.regressionCount;
};

const summarizeIntroduced = (rows: RunIterationRow[]) => {
    return {
        runs: rows.length,
        withAny: rows.filter((row) => introduced(row) > 0).length,
        newAxe: rows.reduce((sum, row) => sum + row.newIssueCount, 0),
        broken: rows.reduce((sum, row) => sum + row.regressionCount, 0),
        avgIntroduced: mean(rows.map(introduced)),
        avgNewAxe: mean(rows.map((row) => row.newIssueCount)),
        avgBroken: mean(rows.map((row) => row.regressionCount)),
        avgNet: mean(rows.map((row) => row.fixedIssueCount - introduced(row))),
        avgFixed: mean(rows.map((row) => row.fixedIssueCount)),
    };
};

const oneDecimal = (value: number | null): string => {
    return value === null ? "—" : value.toFixed(1);
};

export const IntroducedCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.peach;
    // A component that stopped rendering can't be scanned, so its "new" issues aren't measurable.
    const selected = selectRows(rows, filters).filter((row) => row.errorType !== "render_error");
    const overall = summarizeIntroduced(selected);
    const byModel = [...groupBy(selected, (row) => row.model)]
        .map(([model, modelRows]) => ({ model, summary: summarizeIntroduced(modelRows) }))
        .sort((a, b) => (b.summary.avgIntroduced ?? 0) - (a.summary.avgIntroduced ?? 0));
    const ticks = niceTicks(0, Math.max(1, ...byModel.map(({ summary }) => summary.avgIntroduced ?? 0)));

    return (
        <StatCard
            tone="peach"
            label="Issues introduced"
            hero={oneDecimal(overall.avgIntroduced)}
            unit="per run"
            description={
                <>
                    {overall.withAny} of {overall.runs} runs that still rendered left at least one new issue {afterIterations(filters.iteration)}:{" "}
                    {overall.newAxe} new axe violations and {overall.broken} broken checks. Per run, models fixed {oneDecimal(overall.avgFixed)} and
                    introduced {oneDecimal(overall.avgIntroduced)}.
                </>
            }
            note={`All components · ${promptNote(filters)} · ${plural(overall.runs, "run")} that rendered · ${plural(byModel.length, "model")}`}
            fileName="issues-introduced"
            empty={overall.runs === 0 ? NO_RUNS : null}
            legend={[
                { label: "New axe violation", swatch: <Swatch color={tone.strong} /> },
                { label: "Broke a passing check", swatch: <Swatch color={tone.mid} /> },
            ]}
            table={{
                columns: ["Model", "Introduced per run", "Runs with any", "New axe", "Broken checks", "Net per run"],
                rows: byModel.map(({ model, summary }) => [
                    modelLabel(model),
                    oneDecimal(summary.avgIntroduced),
                    `${summary.withAny} of ${summary.runs}`,
                    summary.newAxe,
                    summary.broken,
                    signed(summary.avgNet),
                ]),
            }}
        >
            <StackedBars
                tone={tone}
                domain={[0, ticks[ticks.length - 1]]}
                ticks={ticks}
                format={(value) => String(value)}
                segments={[
                    { key: "newAxe", label: "New axe violation", color: tone.strong },
                    { key: "broken", label: "Broke a passing check", color: tone.mid },
                ]}
                data={byModel.map(({ model, summary }) => ({
                    label: modelLabel(model),
                    newAxe: summary.avgNewAxe ?? 0,
                    broken: summary.avgBroken ?? 0,
                    tip: [
                        { value: oneDecimal(summary.avgIntroduced), label: "issues introduced per run" },
                        { value: `${summary.withAny} of ${summary.runs}`, label: "runs introduced any" },
                        { value: oneDecimal(summary.avgNewAxe), label: "new axe violations", key: <Swatch color={tone.strong} /> },
                        { value: oneDecimal(summary.avgBroken), label: "broken checks", key: <Swatch color={tone.mid} /> },
                        { value: signed(summary.avgNet), label: "net issues fixed per run" },
                    ],
                }))}
            />
        </StatCard>
    );
};
