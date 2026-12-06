import { useState } from "react";

import { mixOklab, textOn } from "../../lib/color";
import { pct } from "../../lib/format";
import type { Tone } from "../../lib/tones";
import { FloatingTip, TipBox, type HoverState } from "./tooltip";
import { useElementSize } from "./utils";

export interface HeatCell {
    value: number | null;
    runs: number;
}

interface HeatmapProps {
    rows: string[];
    columns: string[];
    cells: HeatCell[][];
    tone: Tone;
    valueLabel: string;
}

/** Sequential, one hue: pale = 0%, darkest = 100%. Each cell prints its value since a slide has no hover. */
export const Heatmap = ({ rows, columns, cells, tone, valueLabel }: HeatmapProps) => {
    const { ref, width } = useElementSize<HTMLDivElement>();
    const [hover, setHover] = useState<HoverState | null>(null);

    const fill = (value: number) => {
        return mixOklab(tone.pale, tone.strong, value);
    };

    return (
        <div ref={ref} className="relative flex h-full flex-col" onMouseLeave={() => setHover(null)}>
            <div
                className="grid flex-1 gap-[2px] text-[12px]"
                style={{ gridTemplateColumns: `minmax(96px, auto) repeat(${columns.length}, minmax(0, 1fr))`, gridAutoRows: "minmax(0, 1fr)" }}
                role="table"
                aria-label={`${valueLabel} by model and component`}
            >
                <div role="columnheader" />
                {columns.map((column) => (
                    <div key={column} role="columnheader" className="flex items-end justify-center pb-1 text-center text-[11px] leading-tight font-medium">
                        {column}
                    </div>
                ))}

                {rows.map((row, rowIndex) => (
                    <div key={row} role="row" className="contents">
                        <div role="rowheader" className="flex items-center justify-end pr-2 text-right">
                            {row}
                        </div>
                        {cells[rowIndex].map((cell, columnIndex) => {
                            const background = cell.value === null ? "transparent" : fill(cell.value);

                            return (
                                <div
                                    key={columnIndex}
                                    role="cell"
                                    className="flex items-center justify-center rounded-[3px] font-semibold tabular-nums"
                                    style={{
                                        background,
                                        color: cell.value === null ? tone.ink : textOn(background, tone.ink),
                                    }}
                                    onMouseMove={(event) => {
                                        const box = event.currentTarget.getBoundingClientRect();
                                        const parent = ref.current?.getBoundingClientRect();
                                        setHover({
                                            x: box.right - (parent?.left ?? 0),
                                            y: box.top + box.height / 2 - (parent?.top ?? 0),
                                            content: (
                                                <TipBox
                                                    title={`${row} · ${columns[columnIndex]}`}
                                                    rows={[
                                                        { value: pct(cell.value), label: valueLabel },
                                                        { value: String(cell.runs), label: cell.runs === 1 ? "run" : "runs" },
                                                    ]}
                                                />
                                            ),
                                        });
                                    }}
                                >
                                    {pct(cell.value)}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>

            <div className="mt-3 flex items-center gap-2 text-[11px]">
                <span>0%</span>
                <span
                    aria-hidden="true"
                    className="h-2 flex-1 rounded-full"
                    style={{ background: `linear-gradient(to right, ${[0, 0.25, 0.5, 0.75, 1].map(fill).join(", ")})` }}
                />
                <span>100% {valueLabel.toLowerCase()}</span>
            </div>

            <FloatingTip hover={hover} width={width} />
        </div>
    );
};
