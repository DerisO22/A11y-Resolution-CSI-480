import { useState } from "react";

import type { Tone } from "../../lib/tones";
import { Swatch } from "../StatCard";
import { FloatingTip, TipBox, type HoverState } from "./tooltip";
import { useElementSize } from "./utils";

export interface WafflePart {
    label: string;
    count: number;
    color: string;
    outline?: string;
}

interface WaffleProps {
    parts: WafflePart[];
    tone: Tone;
    ariaLabel: string;
}

const GAP = 3;

/** 100 squares, one per percent of the total, filled part by part from the top left. */
export const Waffle = ({ parts, tone, ariaLabel }: WaffleProps) => {
    const { ref, width, height } = useElementSize<HTMLDivElement>();
    const [hover, setHover] = useState<HoverState | null>(null);

    const total = parts.reduce((sum, part) => sum + part.count, 0);
    const exact = parts.map((part) => (total === 0 ? 0 : (part.count / total) * 100));
    const cells = exact.map(Math.floor);
    const remainders = exact.map((value, index) => ({ index, rest: value - cells[index] })).sort((a, b) => b.rest - a.rest);
    for (let i = 0; i < 100 - cells.reduce((sum, value) => sum + value, 0) && total > 0; i++) {
        cells[remainders[i].index] += 1;
    }

    const owner = cells.flatMap((count, partIndex) => Array.from({ length: count }, () => partIndex));
    const side = Math.min(height, width * 0.62);
    const cell = (side - GAP * 9) / 10;

    return (
        <div ref={ref} className="relative flex h-full w-full items-center gap-6" onMouseLeave={() => setHover(null)}>
            {width > 0 && (
                <svg width={side} height={side} role="img" aria-label={ariaLabel} className="shrink-0">
                    {Array.from({ length: 100 }, (_, index) => {
                        const partIndex = owner[index];
                        const part = parts[partIndex];
                        const column = index % 10;
                        const row = Math.floor(index / 10);

                        return (
                            <rect
                                key={index}
                                x={column * (cell + GAP)}
                                y={row * (cell + GAP)}
                                width={cell}
                                height={cell}
                                rx={2}
                                fill={part?.color ?? "transparent"}
                                stroke={part?.outline}
                                strokeWidth={part?.outline ? 1 : 0}
                                onMouseMove={() => {
                                    if (!part) {
                                        return;
                                    }
                                    setHover({
                                        x: column * (cell + GAP) + cell,
                                        y: row * (cell + GAP) + cell / 2,
                                        content: (
                                            <TipBox
                                                title={part.label}
                                                rows={[{ value: String(part.count), label: `claims (${Math.round((part.count / total) * 100)}%)` }]}
                                            />
                                        ),
                                    });
                                }}
                            />
                        );
                    })}
                </svg>
            )}

            <ul className="space-y-4 text-[12px]">
                {parts.map((part) => (
                    <li key={part.label}>
                        <span className="flex items-center gap-1.5">
                            <Swatch color={part.color} outline={part.outline} />
                            {part.label}
                        </span>
                        <span className="mt-0.5 block font-serif text-[26px] leading-tight" style={{ color: tone.ink }}>
                            {part.count}
                        </span>
                    </li>
                ))}
                <li className="text-[11px] leading-snug">1 square = 1% of claims</li>
            </ul>

            <FloatingTip hover={hover} width={width} />
        </div>
    );
};
