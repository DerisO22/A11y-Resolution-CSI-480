import { CartesianGrid, ResponsiveContainer, Scatter, ScatterChart, Tooltip, XAxis, YAxis } from "recharts";

import type { Tone } from "../../lib/tones";
import { TipBox, type TipRow } from "./tooltip";
import { axisTick, niceTicks, PERCENT_TICKS, percentTick, useElementSize } from "./utils";

export interface ScatterDatum {
    label: string;
    x: number;
    y: number;
    tip: TipRow[];
}

interface LabeledScatterProps {
    data: ScatterDatum[];
    tone: Tone;
    xLabel: string;
    xFormat: (value: number) => string;
}

type Placement = { dx: number; dy: number; anchor: "start" | "middle" | "end" };

const MARGIN = { top: 14, right: 18, bottom: 18, left: -12 };
const Y_AXIS_WIDTH = 60;
const X_AXIS_HEIGHT = 30;
const CANDIDATES: Placement[] = [
    { dx: 10, dy: 4, anchor: "start" },
    { dx: -10, dy: 4, anchor: "end" },
    { dx: 0, dy: -11, anchor: "middle" },
    { dx: 0, dy: 19, anchor: "middle" },
];

interface Box {
    left: number;
    right: number;
    top: number;
    bottom: number;
}

const overlaps = (a: Box, b: Box): boolean => {
    return a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;
};

/** Greedy label placement: right of the dot, else left, above, below, avoiding other labels and dots. */
const placeLabels = (data: ScatterDatum[], xMax: number, plotWidth: number, plotHeight: number): Map<string, Placement> => {
    const placements = new Map<string, Placement>();
    const toPixel = (datum: ScatterDatum) => ({ px: (datum.x / xMax) * plotWidth, py: (1 - datum.y) * plotHeight });
    const dots: Box[] = data.map((datum) => {
        const { px, py } = toPixel(datum);
        return { left: px - 7, right: px + 7, top: py - 7, bottom: py + 7 };
    });
    const placed: Box[] = [];

    for (const datum of [...data].sort((a, b) => b.y - a.y)) {
        const { px, py } = toPixel(datum);
        const textWidth = datum.label.length * 6.3;

        const boxFor = (placement: Placement): Box => {
            const left = placement.anchor === "start" ? px + placement.dx : placement.anchor === "end" ? px + placement.dx - textWidth : px - textWidth / 2;
            return { left, right: left + textWidth, top: py + placement.dy - 10, bottom: py + placement.dy + 2 };
        };

        const choice =
            CANDIDATES.find((placement) => {
                const box = boxFor(placement);
                const inside = box.left >= -4 && box.right <= plotWidth + MARGIN.right && box.top >= -MARGIN.top && box.bottom <= plotHeight + 4;
                const ownDot = dots[data.indexOf(datum)];
                const clear = [...placed, ...dots.filter((dot) => dot !== ownDot)].every((other) => !overlaps(box, other));
                return inside && clear;
            }) ?? CANDIDATES[0];

        placements.set(datum.label, choice);
        placed.push(boxFor(choice));
    }

    return placements;
};

/** One dot per model, each named beside it. Up and to the left is better. */
export const LabeledScatter = ({ data, tone, xLabel, xFormat }: LabeledScatterProps) => {
    const { ref, width, height } = useElementSize<HTMLDivElement>();
    const xTicks = niceTicks(0, Math.max(1, ...data.map((datum) => datum.x)));
    const xMax = xTicks[xTicks.length - 1];
    const plotWidth = width - MARGIN.left - MARGIN.right - Y_AXIS_WIDTH;
    const plotHeight = height - MARGIN.top - MARGIN.bottom - X_AXIS_HEIGHT;
    const placements = placeLabels(data, xMax, plotWidth, plotHeight);

    return (
        <div ref={ref} className="h-full w-full">
            <ResponsiveContainer width="100%" height="100%">
                <ScatterChart margin={MARGIN}>
                    <CartesianGrid stroke={tone.grid} />
                    <XAxis
                        type="number"
                        dataKey="x"
                        domain={[0, xMax]}
                        ticks={xTicks}
                        tickFormatter={xFormat}
                        tick={axisTick(tone.muted)}
                        axisLine={false}
                        tickLine={false}
                        height={X_AXIS_HEIGHT}
                        label={{ value: xLabel, position: "insideBottom", offset: -14, fill: tone.muted, fontSize: 11 }}
                    />
                    <YAxis
                        type="number"
                        dataKey="y"
                        domain={[0, 1]}
                        ticks={PERCENT_TICKS}
                        tickFormatter={percentTick}
                        tick={axisTick(tone.muted)}
                        axisLine={false}
                        tickLine={false}
                        width={Y_AXIS_WIDTH}
                    />
                    <Tooltip
                        cursor={false}
                        content={({ active, payload }) => {
                            const datum = payload?.[0]?.payload as ScatterDatum | undefined;
                            if (!active || !datum) {
                                return null;
                            }

                            return <TipBox title={datum.label} rows={datum.tip} />;
                        }}
                    />
                    <Scatter
                        data={data}
                        fill={tone.strong}
                        isAnimationActive={false}
                        shape={(props: { cx?: number; cy?: number; payload?: ScatterDatum }) => {
                            const placement = placements.get(props.payload?.label ?? "") ?? CANDIDATES[0];
                            const cx = props.cx ?? 0;
                            const cy = props.cy ?? 0;

                            return (
                                <g>
                                    <circle cx={cx} cy={cy} r={12} fill="transparent" />
                                    <circle cx={cx} cy={cy} r={6} fill={tone.strong} stroke={tone.surface} strokeWidth={2} />
                                    <text x={cx + placement.dx} y={cy + placement.dy} textAnchor={placement.anchor} fill={tone.ink} fontSize={11.5} fontWeight={500}>
                                        {props.payload?.label}
                                    </text>
                                </g>
                            );
                        }}
                    />
                </ScatterChart>
            </ResponsiveContainer>
        </div>
    );
};
