import { useState } from "react";

import type { Tone } from "../../lib/tones";
import { Swatch } from "../StatCard";
import { FloatingTip, TipBox, type HoverState } from "./tooltip";
import { useElementSize } from "./utils";

export interface SeverityRow {
    label: string;
    emphasis?: boolean;
    cells: Array<Record<string, number>>;
}

interface SeverityGridProps {
    rows: SeverityRow[];
    columns: string[];
    levels: Array<{ name: string; color: string }>;
    tone: Tone;
}

/** One 100% bar per model and pass, split by severity level from best (left) to worst (right). */
export const SeverityGrid = ({ rows, columns, levels, tone }: SeverityGridProps) => {
    const { ref, width } = useElementSize<HTMLDivElement>();
    const [hover, setHover] = useState<HoverState | null>(null);

    return (
        <div ref={ref} className="relative h-full" onMouseLeave={() => setHover(null)}>
            <div
                className="grid h-full items-center gap-x-3 text-[12px]"
                style={{ gridTemplateColumns: `minmax(96px, auto) repeat(${columns.length}, minmax(0, 1fr))`, gridTemplateRows: `18px repeat(${rows.length}, minmax(0, 1fr))` }}
                role="table"
                aria-label="Share of runs at each severity level, by model and pass"
            >
                <div role="columnheader" />
                {columns.map((column) => (
                    <div key={column} role="columnheader" className="text-center text-[11px]" style={{ color: tone.muted }}>
                        {column}
                    </div>
                ))}

                {rows.map((row) => (
                    <div key={row.label} role="row" className="contents">
                        <div role="rowheader" className={`text-right ${row.emphasis ? "font-semibold" : ""}`}>
                            {row.label}
                        </div>
                        {row.cells.map((counts, columnIndex) => {
                            const total = levels.reduce((sum, level) => sum + (counts[level.name] ?? 0), 0);

                            return (
                                <div
                                    key={columnIndex}
                                    role="cell"
                                    className={`flex gap-[2px] ${row.emphasis ? "h-4" : "h-3"}`}
                                    onMouseMove={(event) => {
                                        const box = event.currentTarget.getBoundingClientRect();
                                        const parent = ref.current?.getBoundingClientRect();
                                        setHover({
                                            x: box.right - (parent?.left ?? 0),
                                            y: box.top + box.height / 2 - (parent?.top ?? 0),
                                            content: (
                                                <TipBox
                                                    title={`${row.label} · ${columns[columnIndex]}`}
                                                    rows={levels
                                                        .filter((level) => (counts[level.name] ?? 0) > 0)
                                                        .map((level) => ({
                                                            value: `${counts[level.name]} of ${total}`,
                                                            label: level.name,
                                                            key: <Swatch color={level.color} />,
                                                        }))}
                                                />
                                            ),
                                        });
                                    }}
                                >
                                    {total === 0 ? (
                                        <div className="h-full flex-1 rounded-[3px]" style={{ background: tone.grid }} />
                                    ) : (
                                        levels
                                            .filter((level) => (counts[level.name] ?? 0) > 0)
                                            .map((level) => (
                                                <div
                                                    key={level.name}
                                                    className="h-full first:rounded-l-[3px] last:rounded-r-[3px]"
                                                    style={{ flexGrow: counts[level.name], flexBasis: 0, background: level.color }}
                                                />
                                            ))
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ))}
            </div>
            <FloatingTip hover={hover} width={width} />
        </div>
    );
};
