import { IterationLines, type IterationPoint } from "../components/charts/IterationLines";
import { LineKey, StatCard } from "../components/StatCard";
import { TARGET_ITERATIONS } from "../config";
import { pct, pts } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { distinct, mean, selectRows } from "../lib/metrics";
import { TONES } from "../lib/tones";
import type { RunIterationRow } from "../types";
import { NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

const meanFixRate = (rows: RunIterationRow[]): number | null => {
    return mean(rows.map((row) => row.fixRate).filter((rate): rate is number => rate !== null));
};

export const IterationsCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.lavender;
    const selected = selectRows(rows, filters, { ignoreIteration: true }).filter((row) => row.category === "unclean");
    const models = distinct(selected.map((row) => row.model));
    const steps = Array.from({ length: TARGET_ITERATIONS + 1 }, (_, iteration) => iteration);

    const points: IterationPoint[] = steps.map((iteration) => {
        const atStep = selected.filter((row) => row.iteration === iteration);
        const point: IterationPoint = { label: iteration === 0 ? "Start" : `Pass ${iteration}`, overall: meanFixRate(atStep) };
        for (const model of models) {
            point[modelLabel(model)] = meanFixRate(atStep.filter((row) => row.model === model));
        }
        return point;
    });

    const first = points[1]?.overall ?? null;
    const last = points[TARGET_ITERATIONS]?.overall ?? null;
    const gains = steps.slice(2).map((iteration) => ({
        iteration,
        gain: (points[iteration].overall ?? 0) - (points[iteration - 1].overall ?? 0),
    }));
    const runs = selected.filter((row) => row.iteration === 0).length;

    return (
        <StatCard
            tone="lavender"
            label="More iterations"
            hero={first !== null && last !== null ? pts(last - first) : "—"}
            description={
                <>
                    Letting the model rescan and try again raised the fix rate from {pct(first)} after one pass to {pct(last)} after{" "}
                    {TARGET_ITERATIONS}.{" "}
                    {gains.map(({ iteration, gain }) => `Pass ${iteration} added ${pts(gain)}`).join(", ")}.
                </>
            }
            note={`Unclean components · ${promptNote(filters)} · ${runsNote(runs, models.length)}`}
            fileName="more-iterations"
            empty={runs === 0 ? NO_RUNS : null}
            legend={[
                { label: "Mean of all models", swatch: <LineKey color={tone.strong} width={3} /> },
                { label: "Each model", swatch: <LineKey color={tone.soft} width={1.5} /> },
            ]}
            table={{
                columns: ["Model", ...points.map((point) => point.label)],
                rows: [
                    ["All models", ...points.map((point) => pct(point.overall))],
                    ...models.map((model) => [modelLabel(model), ...points.map((point) => pct(point[modelLabel(model)] as number | null))]),
                ],
            }}
        >
            <IterationLines data={points} models={models.map(modelLabel)} tone={tone} overallLabel="mean of all models" />
        </StatCard>
    );
};
