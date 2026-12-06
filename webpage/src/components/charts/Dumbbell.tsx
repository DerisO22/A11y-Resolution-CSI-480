import { useState } from "react";

import { pct, pts } from "../../lib/format";
import type { Tone } from "../../lib/tones";
import { DotKey } from "../StatCard";
import { FloatingTip, TipBox, type HoverState } from "./tooltip";
import { PERCENT_TICKS, percentTick, useElementSize } from "./utils";

export interface DumbbellDatum {
    label: string;
    from: number | null;
    to: number | null;
}

interface DumbbellProps {
    data: DumbbellDatum[];
    tone: Tone;
    fromLabel: string;
    toLabel: string;
}

const DELTA_WIDTH = 58;
const AXIS_HEIGHT = 20;
const EDGE = 12;

/** Before -> after per row: hollow dot for `from`, solid dot for `to`, the change printed at the right. Names sit above each row. */
export const Dumbbell = ({ data, tone, fromLabel, toLabel }: DumbbellProps) => {
    const { ref, width, height } = useElementSize<HTMLDivElement>();
    const [hover, setHover] = useState<HoverState | null>(null);

    const plotWidth = Math.max(0, width - DELTA_WIDTH - EDGE * 2);
    const rowHeight = Math.min(46, (height - AXIS_HEIGHT) / Math.max(1, data.length));
    const plotBottom = rowHeight * data.length;
    const x = (value: number) => {
        return EDGE + value * plotWidth;
    };

    return (
        <div ref={ref} className="relative h-full w-full" onMouseLeave={() => setHover(null)}>
            {width > 0 && (
                <svg width={width} height={height} role="img" aria-label={`${fromLabel} versus ${toLabel} fix rate by model`}>
                    {PERCENT_TICKS.map((tick) => (
                        <g key={tick}>
                            <line x1={x(tick)} x2={x(tick)} y1={0} y2={plotBottom} stroke={tone.grid} />
                            <text x={x(tick)} y={plotBottom + 15} textAnchor="middle" fill={tone.muted} fontSize={11}>
                                {percentTick(tick)}
                            </text>
                        </g>
                    ))}

                    {data.map((datum, index) => {
                        const top = rowHeight * index;
                        const y = top + rowHeight * 0.68;
                        const hasBoth = datum.from !== null && datum.to !== null;
                        const change = hasBoth ? (datum.to ?? 0) - (datum.from ?? 0) : null;

                        return (
                            <g
                                key={datum.label}
                                onMouseMove={() => {
                                    setHover({
                                        x: x(Math.max(datum.from ?? 0, datum.to ?? 0)),
                                        y,
                                        content: (
                                            <TipBox
                                                title={datum.label}
                                                rows={[
                                                    { value: pct(datum.to), label: toLabel, key: <DotKey fill={tone.strong} /> },
                                                    { value: pct(datum.from), label: fromLabel, key: <DotKey fill={tone.pale} stroke={tone.strong} /> },
                                                    ...(change !== null ? [{ value: pts(change), label: "change" }] : []),
                                                ]}
                                            />
                                        ),
                                    });
                                }}
                            >
                                <rect x={0} y={top} width={width} height={rowHeight} fill="transparent" />
                                <text x={EDGE - 2} y={top + rowHeight * 0.32} fill={tone.ink} fontSize={12}>
                                    {datum.label}
                                </text>
                                {hasBoth && (
                                    <line x1={x(datum.from ?? 0)} x2={x(datum.to ?? 0)} y1={y} y2={y} stroke={tone.mark} strokeWidth={2} strokeLinecap="round" />
                                )}
                                {datum.from !== null && <circle cx={x(datum.from)} cy={y} r={5} fill={tone.pale} stroke={tone.strong} strokeWidth={1.5} />}
                                {datum.to !== null && <circle cx={x(datum.to)} cy={y} r={5.5} fill={tone.strong} stroke={tone.surface} strokeWidth={2} />}
                                {change !== null && (
                                    <text x={width - 2} y={y + 4} textAnchor="end" fill={tone.ink} fontSize={12} fontWeight={600}>
                                        {pts(change)}
                                    </text>
                                )}
                            </g>
                        );
                    })}
                </svg>
            )}
            <FloatingTip hover={hover} width={width} />
        </div>
    );
};
