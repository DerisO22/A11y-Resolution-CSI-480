import { StackedBars } from "../components/charts/StackedBars";
import { PERCENT_TICKS, percentTick } from "../components/charts/utils";
import { StatCard, Swatch } from "../components/StatCard";
import { pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { ERROR_COLORS, TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

const SEGMENTS = [
    { key: "render", label: "Stopped rendering", color: ERROR_COLORS.render_error },
    { key: "model", label: "Unusable output", color: ERROR_COLORS.model_error },
    { key: "regression", label: "Broke a passing check", color: ERROR_COLORS.regression },
];

export const ErrorRateCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.peach;
    const selected = selectRows(rows, filters);
    const overall = summarize(selected);
    const byModel = summarizeBy(selected, (row) => row.model).sort((a, b) => (b.summary.errorRate ?? 0) - (a.summary.errorRate ?? 0));

    return (
        <StatCard
            tone="peach"
            label="Error rate"
            hero={pct(overall.errorRate)}
            description={
                <>
                    {overall.errorRuns} of {overall.runs} runs went wrong {afterIterations(filters.iteration)}: the component stopped rendering (
                    {overall.renderErrors}), the output couldn't be used ({overall.modelErrors}), or a passing check started failing (
                    {overall.regressions}).
                </>
            }
            note={`All components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="error-rate"
            empty={overall.runs === 0 ? NO_RUNS : null}
            legend={[
                ...SEGMENTS.map((segment) => ({ label: segment.label, swatch: <Swatch color={segment.color} /> })),
                { label: "No error", swatch: <Swatch color={tone.pale} /> },
            ]}
            table={{
                columns: ["Model", "Error rate", "Rendering", "Output", "Regression", "Runs"],
                rows: byModel.map(({ key, summary }) => [
                    modelLabel(key),
                    pct(summary.errorRate),
                    summary.renderErrors,
                    summary.modelErrors,
                    summary.regressions,
                    summary.runs,
                ]),
            }}
        >
            <StackedBars
                tone={tone}
                domain={[0, 1]}
                ticks={PERCENT_TICKS}
                format={percentTick}
                segments={[...SEGMENTS, { key: "ok", label: "No error", color: tone.pale }]}
                data={byModel.map(({ key, summary }) => ({
                    label: modelLabel(key),
                    render: summary.renderErrors / summary.runs,
                    model: summary.modelErrors / summary.runs,
                    regression: summary.regressions / summary.runs,
                    ok: 1 - summary.errorRuns / summary.runs,
                    tip: [
                        { value: pct(summary.errorRate), label: `of ${summary.runs} runs had an error` },
                        { value: String(summary.renderErrors), label: "stopped rendering", key: <Swatch color={ERROR_COLORS.render_error} /> },
                        { value: String(summary.modelErrors), label: "unusable output", key: <Swatch color={ERROR_COLORS.model_error} /> },
                        { value: String(summary.regressions), label: "broke a passing check", key: <Swatch color={ERROR_COLORS.regression} /> },
                    ],
                }))}
            />
        </StatCard>
    );
};
