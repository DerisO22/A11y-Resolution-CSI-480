import { MeterList } from "../components/charts/MeterList";
import { StatCard } from "../components/StatCard";
import { pct } from "../lib/format";
import { componentLabel, issueLabel } from "../lib/labels";
import { issueResolution, selectRows } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, type CardProps } from "./shared";

const SHOWN = 7;

export const HardestIssuesCard = ({ rows, filters }: CardProps) => {
    const selected = selectRows(rows, filters).filter((row) => row.category === "unclean");
    const issues = issueResolution(selected).sort((a, b) => a.rate - b.rate || b.present - a.present);
    const hardest = issues[0];
    const easiest = issues[issues.length - 1];

    return (
        <StatCard
            tone="sage"
            label="Hardest issue"
            hero={pct(hardest?.rate)}
            description={
                hardest && easiest ? (
                    <>
                        The least-fixed issue was “{issueLabel(hardest.kind, hardest.name)}” in the {componentLabel(hardest.annotationId).toLowerCase()},
                        fixed in {pct(hardest.rate)} of runs {afterIterations(filters.iteration)}. The most-fixed was “
                        {issueLabel(easiest.kind, easiest.name)}” in the {componentLabel(easiest.annotationId).toLowerCase()} ({pct(easiest.rate)}).
                    </>
                ) : (
                    "How often each seeded issue was fixed, in the runs that started with it."
                )
            }
            note={`Unclean components · ${promptNote(filters)} · ${Math.min(SHOWN, issues.length)} least-fixed of ${issues.length} issues`}
            fileName="hardest-issues"
            empty={issues.length === 0 ? NO_RUNS : null}
            table={{
                columns: ["Issue", "Component", "Fixed", "Runs"],
                rows: issues.map((issue) => [
                    issueLabel(issue.kind, issue.name),
                    componentLabel(issue.annotationId),
                    pct(issue.rate),
                    issue.present,
                ]),
            }}
        >
            <MeterList
                tone={TONES.sage}
                data={issues.slice(0, SHOWN).map((issue) => ({
                    label: issueLabel(issue.kind, issue.name),
                    sublabel: componentLabel(issue.annotationId),
                    value: issue.rate,
                    display: pct(issue.rate),
                    tip: [
                        { value: pct(issue.rate), label: "of runs fixed it" },
                        { value: `${issue.fixed} of ${issue.present}`, label: "runs" },
                    ],
                }))}
            />
        </StatCard>
    );
};
