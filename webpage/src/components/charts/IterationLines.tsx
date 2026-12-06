import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { pct } from "../../lib/format";
import type { Tone } from "../../lib/tones";
import { LineKey } from "../StatCard";
import { TipBox } from "./tooltip";
import { axisTick, PERCENT_TICKS, percentTick } from "./utils";

export interface IterationPoint {
    label: string;
    overall: number | null;
    [model: string]: number | string | null;
}

interface IterationLinesProps {
    data: IterationPoint[];
    models: string[];
    tone: Tone;
    overallLabel: string;
}

/** Emphasis: the mean across models is the story, each model is a thin context line. */
export const IterationLines = ({ data, models, tone, overallLabel }: IterationLinesProps) => {
    const lastIndex = data.length - 1;

    return (
        <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 8, right: 74, bottom: 0, left: -12 }}>
                <CartesianGrid vertical={false} stroke={tone.grid} />
                <XAxis dataKey="label" tick={axisTick(tone.muted)} axisLine={{ stroke: tone.grid }} tickLine={false} padding={{ left: 8, right: 8 }} />
                <YAxis domain={[0, 1]} ticks={PERCENT_TICKS} tickFormatter={percentTick} tick={axisTick(tone.muted)} axisLine={false} tickLine={false} />
                <Tooltip
                    cursor={{ stroke: tone.ink, strokeOpacity: 0.35 }}
                    content={({ active, payload, label }) => {
                        const point = payload?.[0]?.payload as IterationPoint | undefined;
                        if (!active || !point) {
                            return null;
                        }

                        const modelRows = models
                            .map((model) => ({ model, value: point[model] as number | null }))
                            .sort((a, b) => (b.value ?? -1) - (a.value ?? -1))
                            .map(({ model, value }) => ({ value: pct(value), label: model, key: <LineKey color={tone.soft} width={1.5} /> }));

                        return (
                            <TipBox
                                title={String(label)}
                                rows={[{ value: pct(point.overall), label: overallLabel, key: <LineKey color={tone.strong} width={3} /> }, ...modelRows]}
                            />
                        );
                    }}
                />
                {models.map((model) => (
                    <Line
                        key={model}
                        dataKey={model}
                        stroke={tone.soft}
                        strokeWidth={1.5}
                        dot={false}
                        activeDot={false}
                        isAnimationActive={false}
                        connectNulls
                    />
                ))}
                <Line
                    dataKey="overall"
                    stroke={tone.strong}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    dot={{ r: 4, fill: tone.strong, stroke: tone.surface, strokeWidth: 2 }}
                    activeDot={{ r: 5, fill: tone.strong, stroke: tone.surface, strokeWidth: 2 }}
                    isAnimationActive={false}
                    label={({ x, y, index, value }) => {
                        if (index !== lastIndex) {
                            return null;
                        }

                        return (
                            <text x={Number(x) + 10} y={Number(y) + 4} fill={tone.ink} fontSize={12} fontWeight={600}>
                                {pct(Number(value))}
                            </text>
                        );
                    }}
                />
            </LineChart>
        </ResponsiveContainer>
    );
};
