import { useState, type ReactNode } from "react";

import { AriaCard } from "./cards/AriaCard";
import { ComponentCard } from "./cards/ComponentCard";
import { EfficiencyCard } from "./cards/EfficiencyCard";
import { ErrorRateCard } from "./cards/ErrorRateCard";
import { FalseAlarmCard } from "./cards/FalseAlarmCard";
import { FixRateCard } from "./cards/FixRateCard";
import { GuidedCard } from "./cards/GuidedCard";
import { HallucinationCard } from "./cards/HallucinationCard";
import { HardestIssuesCard } from "./cards/HardestIssuesCard";
import { IntroducedCard } from "./cards/IntroducedCard";
import { IterationsCard } from "./cards/IterationsCard";
import { SeverityCard } from "./cards/SeverityCard";
import type { CardProps } from "./cards/shared";
import { TimeCard } from "./cards/TimeCard";
import { TokensCard } from "./cards/TokensCard";
import { FilterBar } from "./components/FilterBar";
import { SITE, TARGET_ITERATIONS } from "./config";
import { plural } from "./lib/format";
import { distinct } from "./lib/metrics";
import { describeThresholds } from "./lib/severity";
import { useRunData } from "./lib/useRunData";
import type { Filters, IterationChoice, RunIterationRow } from "./types";

const Section = ({ title, intro, children }: { title: string; intro: string; children: ReactNode }) => {
    return (
        <section className="mt-16">
            <h2 className="font-serif text-[32px] leading-tight font-[450] tracking-[-0.01em]">{title}</h2>
            <p className="mt-2 max-w-2xl text-[15px] leading-relaxed">{intro}</p>
            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">{children}</div>
        </section>
    );
};

const Overview = ({ rows }: { rows: RunIterationRow[] }) => {
    const runs = rows.filter((row) => row.iteration === 0);
    const latest = runs.map((row) => row.finishedAt).sort().at(-1);

    return (
        <p className="text-[13px]">
            {plural(runs.length, "run")} · {plural(distinct(runs.map((row) => row.model)).length, "model")} ·{" "}
            {plural(distinct(runs.map((row) => row.annotationId)).length, "component")}
            {latest ? ` · last run ${new Date(latest).toLocaleDateString(undefined, { dateStyle: "medium" })}` : ""}
        </p>
    );
};

const DEFINITIONS: Array<[string, string]> = [
    ["Fix rate", "Share of a component's seeded issues (axe rule per state, or failing check story) that are gone in the final scan, averaged over runs."],
    ["Hallucination rate", "Of the fixes a model claimed that the rescan could check, the share where the issue was still there."],
    ["Error rate", "Share of runs where the component stopped rendering, the model's output couldn't be used, or a passing check started failing."],
    ["False alarm", "On a clean component, the model claimed a problem or changed the code."],
    ["ARIA added", "Net change in aria-* and role attributes between the input and output files."],
    [
        "Issues introduced",
        "Axe violations in the final scan that weren't there at the start (one per rule and story state), plus check stories that passed at the start and fail at the end. Runs that stopped rendering are left out, since they can't be scanned.",
    ],
    ["Severity", describeThresholds()],
    ["Iterations allowed", "Every run allowed three passes. Choosing 1 or 2 shows where those same runs stood after that many passes."],
];

const Dashboard = ({ rows }: { rows: RunIterationRow[] }) => {
    const [filters, setFilters] = useState<Filters>({ iteration: TARGET_ITERATIONS as IterationChoice, promptType: "all" });
    const props: CardProps = { rows, filters };

    return (
        <>
            <div className="z-20 -mx-6 mt-10 border-b border-black/5 bg-page/90 px-6 py-3 backdrop-blur md:sticky md:top-0">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <FilterBar filters={filters} onChange={setFilters} />
                    <Overview rows={rows} />
                </div>
            </div>

            <Section title="Headline numbers" intro="How much the models fixed, how often their claims held up, and how often a run went wrong.">
                <FixRateCard {...props} />
                <HallucinationCard {...props} />
                <ErrorRateCard {...props} />
            </Section>

            <Section
                title="What changes the outcome"
                intro="Telling the model what the scan found, giving it more passes, and whether it leaves working components alone."
            >
                <GuidedCard {...props} />
                <IterationsCard {...props} />
                <FalseAlarmCard {...props} />
            </Section>

            <Section
                title="Severity and side effects"
                intro="How serious the problems left in each component were after each pass, and what the models broke along the way."
            >
                <SeverityCard {...props} />
                <IntroducedCard {...props} />
            </Section>

            <Section title="Where models struggle" intro="Which seeded issues and components were hardest, and how much ARIA the models reached for.">
                <HardestIssuesCard {...props} />
                <ComponentCard {...props} />
                <AriaCard {...props} />
            </Section>

            <Section title="What it costs" intro="Time and tokens per run on local hardware, and how much each model fixed for the time it took.">
                <TimeCard {...props} />
                <TokensCard {...props} />
                <EfficiencyCard {...props} />
            </Section>

            <section className="mt-16 border-t border-black/10 pt-8">
                <h2 className="text-[12px] font-semibold tracking-[0.12em] uppercase">Definitions</h2>
                <dl className="mt-4 grid gap-x-10 gap-y-4 text-[14px] leading-relaxed md:grid-cols-2">
                    {DEFINITIONS.map(([term, definition]) => (
                        <div key={term}>
                            <dt className="font-semibold">{term}</dt>
                            <dd>{definition}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </>
    );
};

export const App = () => {
    const data = useRunData();

    return (
        <main className="mx-auto max-w-[1200px] px-6 pt-14 pb-20">
            <header className="max-w-3xl">
                <h1 className="font-serif text-[48px] leading-[1.05] font-[450] tracking-[-0.02em]">{SITE.title}</h1>
                <p className="mt-4 text-[16px] leading-relaxed">{SITE.subtitle}</p>
            </header>

            {data.status === "loading" && <p className="mt-10 text-[14px]">Loading results…</p>}

            {data.status === "error" && (
                <div className="mt-10 max-w-2xl rounded-md bg-white/60 p-6 text-[14px] leading-relaxed ring-1 ring-black/5">
                    <p className="font-semibold">Couldn't load the results.</p>
                    <p className="mt-1">{data.message}</p>
                    <p className="mt-3">
                        Export them from the server folder with <code className="rounded bg-black/5 px-1">pnpm export:static</code>, which writes{" "}
                        <code className="rounded bg-black/5 px-1">public/data/run-iterations.json</code>.
                    </p>
                </div>
            )}

            {data.status === "ready" && data.rows.length === 0 && (
                <p className="mt-10 text-[14px]">No runs with {TARGET_ITERATIONS} iterations in the exported data yet.</p>
            )}

            {data.status === "ready" && data.rows.length > 0 && <Dashboard rows={data.rows} />}
        </main>
    );
};
