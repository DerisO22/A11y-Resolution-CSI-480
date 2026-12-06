import { Heatmap } from "../components/charts/Heatmap";
import { StatCard } from "../components/StatCard";
import { pct } from "../lib/format";
import { componentLabel, modelLabel } from "../lib/labels";
import { distinct, selectRows, summarize } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const ComponentCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters).filter((row) => row.category === "unclean");
    const components = distinct(selected.map((row) => row.annotationId));
    const byComponent = components
        .map((annotationId) => ({ annotationId, summary: summarize(selected.filter((row) => row.annotationId === annotationId)) }))
        .sort((a, b) => (a.summary.fixRate ?? 0) - (b.summary.fixRate ?? 0));
    const hardest = byComponent[0];
    const easiest = byComponent[byComponent.length - 1];

    const models = distinct(selected.map((row) => row.model)).sort(
        (a, b) => (summarize(selected.filter((row) => row.model === b)).fixRate ?? 0) - (summarize(selected.filter((row) => row.model === a)).fixRate ?? 0),
    );
    const cells = models.map((model) =>
        components.map((annotationId) => {
            const summary = summarize(selected.filter((row) => row.model === model && row.annotationId === annotationId));
            return { value: summary.fixRate, runs: summary.runs };
        }),
    );

    return (
        <StatCard
            tone="lavender"
            label="By component"
            hero={pct(hardest?.summary.fixRate)}
            description={
                hardest && easiest ? (
                    <>
                        The {componentLabel(hardest.annotationId).toLowerCase()} was the hardest to fix ({pct(hardest.summary.fixRate)} of its issues{" "}
                        {afterIterations(filters.iteration)}); the {componentLabel(easiest.annotationId).toLowerCase()} the easiest (
                        {pct(easiest.summary.fixRate)}).
                    </>
                ) : (
                    "Fix rate for each model on each unclean component."
                )
            }
            note={`Unclean components · ${promptNote(filters)} · ${runsNote(selected.length, models.length)}`}
            fileName="fix-rate-by-component"
            empty={components.length === 0 ? NO_RUNS : null}
            table={{
                columns: ["Model", ...components.map(componentLabel)],
                rows: models.map((model, index) => [modelLabel(model), ...cells[index].map((cell) => pct(cell.value))]),
            }}
        >
            <Heatmap
                tone={TONES.lavender}
                rows={models.map(modelLabel)}
                columns={components.map(componentLabel)}
                cells={cells}
                valueLabel="Fixed"
            />
        </StatCard>
    );
};
