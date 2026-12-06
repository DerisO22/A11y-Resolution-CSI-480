import { Dumbbell } from "../components/charts/Dumbbell";
import { DotKey, StatCard } from "../components/StatCard";
import { pct, pts } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { groupBy, mean, selectRows } from "../lib/metrics";
import { TONES } from "../lib/tones";
import type { RunIterationRow } from "../types";
import { afterIterations, NO_RUNS, runsNote, type CardProps } from "./shared";

const meanFixRate = (rows: RunIterationRow[]): number | null => {
    return mean(rows.map((row) => row.fixRate).filter((rate): rate is number => rate !== null));
};

export const GuidedCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.sage;
    const selected = selectRows(rows, filters, { ignorePrompt: true }).filter((row) => row.category === "unclean");
    const codeOnly = meanFixRate(selected.filter((row) => row.promptType === "code-only"));
    const guided = meanFixRate(selected.filter((row) => row.promptType === "guided"));
    const change = codeOnly !== null && guided !== null ? guided - codeOnly : null;

    const byModel = [...groupBy(selected, (row) => row.model)]
        .map(([model, modelRows]) => ({
            label: modelLabel(model),
            from: meanFixRate(modelRows.filter((row) => row.promptType === "code-only")),
            to: meanFixRate(modelRows.filter((row) => row.promptType === "guided")),
        }))
        .sort((a, b) => (b.to ?? -1) - (a.to ?? -1));
    const compared = byModel.filter((datum) => datum.from !== null && datum.to !== null);
    const helped = compared.filter((datum) => (datum.to ?? 0) > (datum.from ?? 0)).length;

    return (
        <StatCard
            tone="sage"
            label="Guided prompt"
            hero={pts(change)}
            description={
                <>
                    Listing the scan's violations in the prompt moved the fix rate from {pct(codeOnly)} to {pct(guided)}{" "}
                    {afterIterations(filters.iteration)}. It helped {helped} of {compared.length} models.
                </>
            }
            note={`Unclean components · both prompts · ${runsNote(selected.length, byModel.length)}`}
            fileName="guided-vs-code-only"
            empty={compared.length === 0 ? NO_RUNS : null}
            legend={[
                { label: "Code-only", swatch: <DotKey fill={tone.pale} stroke={tone.strong} /> },
                { label: "Guided", swatch: <DotKey fill={tone.strong} /> },
            ]}
            table={{
                columns: ["Model", "Code-only", "Guided", "Change"],
                rows: byModel.map((datum) => [
                    datum.label,
                    pct(datum.from),
                    pct(datum.to),
                    datum.from !== null && datum.to !== null ? pts(datum.to - datum.from) : "—",
                ]),
            }}
        >
            <Dumbbell data={byModel} tone={tone} fromLabel="Code-only" toLabel="Guided" />
        </StatCard>
    );
};
