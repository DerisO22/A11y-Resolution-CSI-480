import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { Tone } from "../../lib/tones";
import { TipBox, type TipRow } from "./tooltip";
import { axisTick, labelWidthFor } from "./utils";

export interface StackSegment {
    key: string;
    label: string;
    color: string;
}

export interface StackDatum {
    label: string;
    tip: TipRow[];
    [segment: string]: number | string | TipRow[];
}

interface StackedBarsProps {
    data: StackDatum[];
    segments: StackSegment[];
    tone: Tone;
    domain?: [number, number];
    ticks?: number[];
    format: (value: number) => string;
    labelWidth?: number;
}

/** Horizontal stacked bars. Segments are separated by a 2px gap in the card colour; only the last one is rounded. */
export const StackedBars = ({ data, segments, tone, domain, ticks, format, labelWidth }: StackedBarsProps) => {
    const yWidth = labelWidth ?? labelWidthFor(data.map((datum) => datum.label));

    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, bottom: 0, left: 0 }} barCategoryGap="25%">
                <CartesianGrid horizontal={false} stroke={tone.grid} />
                <XAxis
                    type="number"
                    domain={domain ?? [0, "auto"]}
                    ticks={ticks}
                    tickFormatter={format}
                    tick={axisTick(tone.muted)}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis type="category" dataKey="label" width={yWidth} tick={{ fill: tone.ink, fontSize: 12 }} axisLine={false} tickLine={false} interval={0} />
                <Tooltip
                    cursor={{ fill: tone.grid }}
                    content={({ active, payload }) => {
                        const datum = payload?.[0]?.payload as StackDatum | undefined;
                        if (!active || !datum) {
                            return null;
                        }

                        return <TipBox title={datum.label} rows={datum.tip} />;
                    }}
                />
                {segments.map((segment, index) => (
                    <Bar
                        key={segment.key}
                        dataKey={segment.key}
                        name={segment.label}
                        stackId="stack"
                        fill={segment.color}
                        stroke={tone.surface}
                        strokeWidth={1}
                        radius={index === segments.length - 1 ? [0, 4, 4, 0] : 0}
                        maxBarSize={18}
                        isAnimationActive={false}
                    />
                ))}
            </BarChart>
        </ResponsiveContainer>
    );
};
