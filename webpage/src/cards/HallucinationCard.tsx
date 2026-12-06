import { Waffle } from "../components/charts/Waffle";
import { StatCard } from "../components/StatCard";
import { pct } from "../lib/format";
import { modelLabel } from "../lib/labels";
import { selectRows, summarize, summarizeBy } from "../lib/metrics";
import { TONES } from "../lib/tones";
import { afterIterations, NO_RUNS, promptNote, runsNote, type CardProps } from "./shared";

export const HallucinationCard = ({ rows, filters }: CardProps) => {
    const tone = TONES.lavender;
    const selected = selectRows(rows, filters);
    const overall = summarize(selected);
    const checkable = overall.verified + overall.hallucinated;
    const byModel = summarizeBy(selected, (row) => row.model).sort(
        (a, b) => (b.summary.hallucinationRate ?? -1) - (a.summary.hallucinationRate ?? -1),
    );

    return (
        <StatCard
            tone="lavender"
            label="Hallucination rate"
            hero={pct(overall.hallucinationRate)}
            description={
                <>
                    {overall.hallucinated} of the {checkable} fixes the models claimed (that a rescan could check) weren't actually fixed{" "}
                    {afterIterations(filters.iteration)}. {overall.unmatched} more claims named issues the tools never reported.
                </>
            }
            note={`All components · ${promptNote(filters)} · ${runsNote(overall.runs, byModel.length)}`}
            fileName="hallucination-rate"
            empty={checkable === 0 ? (overall.runs === 0 ? NO_RUNS : "No checkable fix claims in these runs.") : null}
            table={{
                columns: ["Model", "Hallucination rate", "Not fixed", "Verified", "Unmatched"],
                rows: byModel.map(({ key, summary }) => [
                    modelLabel(key),
                    pct(summary.hallucinationRate),
                    summary.hallucinated,
                    summary.verified,
                    summary.unmatched,
                ]),
            }}
        >
            <Waffle
                tone={tone}
                ariaLabel={`${overall.hallucinated} of ${checkable} checkable claimed fixes were not real`}
                parts={[
                    { label: "Claimed, not fixed", count: overall.hallucinated, color: tone.strong },
                    { label: "Claimed and verified", count: overall.verified, color: tone.mid },
                ]}
            />
        </StatCard>
    );
};
