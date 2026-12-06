import { useState } from "react";

import type { Tone } from "../../lib/tones";
import { FloatingTip, TipBox, type HoverState, type TipRow } from "./tooltip";
import { useElementSize } from "./utils";

export interface MeterDatum {
    label: string;
    sublabel?: string;
    value: number;
    display: string;
    tip: TipRow[];
}

/** A name, a figure and a bar per row, each against 100%. Long names get the full width instead of being clipped. */
export const MeterList = ({ data, tone }: { data: MeterDatum[]; tone: Tone }) => {
    const { ref, width } = useElementSize<HTMLDivElement>();
    const [hover, setHover] = useState<HoverState | null>(null);

    return (
        <div ref={ref} className="relative h-full" onMouseLeave={() => setHover(null)}>
            <ul className="flex h-full flex-col justify-between">
                {data.map((datum) => (
                    <li
                        key={`${datum.label}-${datum.sublabel}`}
                        className="text-[12px]"
                        onMouseMove={(event) => {
                            const box = event.currentTarget.getBoundingClientRect();
                            const parent = ref.current?.getBoundingClientRect();
                            setHover({
                                x: Math.min(box.width * datum.value, box.width - 40),
                                y: box.top + box.height / 2 - (parent?.top ?? 0),
                                content: <TipBox title={datum.sublabel ? `${datum.label} · ${datum.sublabel}` : datum.label} rows={datum.tip} />,
                            });
                        }}
                    >
                        <div className="flex items-baseline justify-between gap-3">
                            <span className="min-w-0">
                                <span className="font-medium">{datum.label}</span>
                                {datum.sublabel && <span> · {datum.sublabel}</span>}
                            </span>
                            <span className="font-semibold tabular-nums">{datum.display}</span>
                        </div>
                        <div className="mt-1 h-1.5 rounded-full" style={{ background: tone.pale }}>
                            <div className="h-full rounded-full" style={{ width: `${datum.value * 100}%`, background: tone.mark }} />
                        </div>
                    </li>
                ))}
            </ul>
            <FloatingTip hover={hover} width={width} />
        </div>
    );
};
