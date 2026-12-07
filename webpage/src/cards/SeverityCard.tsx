import { SeverityGrid } from "../components/charts/SeverityGrid";
import { StatCard, Swatch } from "../components/StatCard";
import { SEVERITY, TARGET_ITERATIONS } from "../config";
import { pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { distinct, selectRows } from "../lib/metrics";
import { countLevels, hasSeverityData, SEVERITY_LEVELS, severityLevel, severityRank } from "../lib/severity";
import { TONES } from "../lib/tones";
import type { RunIterationRow } from "../types";
import { NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

const passLabel = (iteration: number): string => {
    return iteration === 0 ? "Start" : `Pass ${iteration}`;
};

const share = (counts: Record<string, number>, names: string[], total: number): number | null => {
    if (total === 0) {
        return null;
    }

    return names.reduce((sum, name) => sum + (counts[name] ?? 0), 0) / total;
};

export const SeverityCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters, { ignoreIteration: true }).filter((row) => row.category === "unclean");
    const passes = Array.from({ length: TARGET_ITERATIONS + 1 }, (_, iteration) => iteration);
    const models = distinct(selected.map((row) => row.model));
    const atPass = (pool: RunIterationRow[], iteration: number) => pool.filter((row) => row.iteration === iteration);

    const start = atPass(selected, 0);
    const end = atPass(selected, TARGET_ITERATIONS);
    const endCounts = countLevels(end);
    const startCounts = countLevels(start);
    const startLevel = SEVERITY_LEVELS.reduce((best, level) => ((startCounts[level.name] ?? 0) > (startCounts[best] ?? 0) ? level.name : best), SEVERITY_LEVELS[0].name);

    const startByRun = new Map(start.map((row) => [row.runId, severityRank(severityLevel(row))]));
    const improved = end.filter((row) => {
        const level = severityLevel(row);
        return level !== SEVERITY.broken.name && severityRank(level) < (startByRun.get(row.runId) ?? 0);
    }).length;

    const levelNames = SEVERITY.levels.map((level) => level.name);
    const best = levelNames.slice(0, 2);
    const worst = levelNames.slice(-2);
    const ordered = models
        .map((model) => ({ model, endRows: atPass(selected, TARGET_ITERATIONS).filter((row) => row.model === model) }))
        .sort((a, b) => {
            const rank = (pool: RunIterationRow[]) => pool.reduce((sum, row) => sum + severityRank(severityLevel(row)), 0) / Math.max(1, pool.length);
            return rank(a.endRows) - rank(b.endRows);
        })
        .map(({ model }) => model);

    const gridRows = [
        { label: "All models", emphasis: true, cells: passes.map((iteration) => countLevels(atPass(selected, iteration))) },
        ...ordered.map((model) => ({
            label: modelLabel(model),
            cells: passes.map((iteration) => countLevels(atPass(selected, iteration).filter((row) => row.model === model))),
        })),
    ];

    const missingData = selected.length > 0 && !hasSeverityData(selected);

    return (
        <StatCard
            tone="sage"
            wide
            label="Severity by pass"
            hero={missingData ? "—" : pct(end.length ? improved / end.length : null)}
            unit={missingData ? undefined : "improved"}
            description={
                end.length > 0 && !missingData ? (
                    <>
                        Share of runs that dropped at least one severity level by pass {TARGET_ITERATIONS}. Most unclean runs started at {startLevel}; at the end{" "}
                        {pct(share(endCounts, best, end.length))} were {best.join(" or ")}, {pct(share(endCounts, worst, end.length))} were still{" "}
                        {worst.join(" or ")}, and {pct(share(endCounts, [SEVERITY.broken.name], end.length))} had stopped rendering.
                    </>
                ) : (
                    "How serious the problems left in each component were after each pass, from the number and impact of the remaining issues."
                )
            }
            note={`Unclean components · ${promptNote(filters)} · ${runsNote(start.length, models.length)} · rows ordered best to worst at the end`}
            fileName="severity-by-pass"
            empty={
                missingData
                    ? "This export has no severity data yet. Rerun pnpm export:static with the updated server."
                    : start.length === 0
                      ? NO_RUNS
                      : null
            }
            legend={SEVERITY_LEVELS.map((level) => ({ label: level.name, swatch: <Swatch color={level.color} /> }))}
            table={{
                columns: ["Model", "Pass", ...SEVERITY_LEVELS.map((level) => level.name)],
                rows: gridRows.flatMap((row) =>
                    row.cells.map((counts, index) => [row.label, passLabel(passes[index]), ...SEVERITY_LEVELS.map((level) => counts[level.name] ?? 0)]),
                ),
            }}
        >
            <SeverityGrid rows={gridRows} columns={passes.map(passLabel)} levels={SEVERITY_LEVELS} tone={TONES.sage} />
        </StatCard>
    );
};
