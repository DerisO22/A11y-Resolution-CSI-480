import type { ReactElement, SVGProps } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import type { Tone } from "../../lib/tones";
import { TipBox, type TipRow } from "./tooltip";
import { axisTick, labelWidthFor } from "./utils";

export interface BarDatum {
    label: string;
    sublabel?: string;
    value: number;
    tip: TipRow[];
}

interface HBarChartProps {
    data: BarDatum[];
    tone: Tone;
    domain: [number, number] | [number | "auto", number | "auto"];
    ticks?: number[];
    format: (value: number) => string;
    tickFormat?: (value: number) => string;
    labelWidth?: number;
}

type TickProps = SVGProps<SVGTextElement> & { payload?: { value: string; index: number } };

const renderTick = ({ x, y, payload }: TickProps, data: BarDatum[], ink: string): ReactElement => {
    const datum = data[payload?.index ?? 0];

    return (
        <g transform={`translate(${x},${y})`}>
            <text x={-8} y={datum?.sublabel ? -3 : 4} textAnchor="end" fill={ink} fontSize={12}>
                {payload?.value}
            </text>
            {datum?.sublabel && (
                <text x={-8} y={11} textAnchor="end" fill={ink} fontSize={10.5}>
                    {datum.sublabel}
                </text>
            )}
        </g>
    );
};

export const HBarChart = ({ data, tone, domain, ticks, format, tickFormat, labelWidth }: HBarChartProps) => {
    const yWidth = labelWidth ?? labelWidthFor(data.map((datum) => datum.label));

    return (
        <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} layout="vertical" margin={{ top: 0, right: 40, bottom: 0, left: 0 }} barCategoryGap="25%">
                <CartesianGrid horizontal={false} stroke={tone.grid} />
                <XAxis
                    type="number"
                    domain={domain}
                    ticks={ticks}
                    tickFormatter={tickFormat ?? format}
                    tick={axisTick(tone.muted)}
                    axisLine={false}
                    tickLine={false}
                />
                <YAxis type="category" dataKey="label" width={yWidth} tick={(props: TickProps) => renderTick(props, data, tone.ink)} axisLine={false} tickLine={false} interval={0} />
                <Tooltip
                    cursor={{ fill: tone.grid }}
                    content={({ active, payload }) => {
                        const datum = payload?.[0]?.payload as BarDatum | undefined;
                        if (!active || !datum) {
                            return null;
                        }

                        return <TipBox title={datum.sublabel ? `${datum.label} · ${datum.sublabel}` : datum.label} rows={datum.tip} />;
                    }}
                />
                <Bar dataKey="value" fill={tone.mark} radius={[0, 4, 4, 0]} maxBarSize={18} isAnimationActive={false}>
                    <LabelList
                        dataKey="value"
                        position="right"
                        formatter={(value) => format(Number(value))}
                        style={{ fill: tone.ink, fontSize: 12, fontWeight: 600 }}
                    />
                </Bar>
            </BarChart>
        </ResponsiveContainer>
    );
};
