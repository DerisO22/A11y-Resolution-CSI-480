import type { ReactNode } from "react";

export interface TipRow {
    value: string;
    label: string;
    key?: ReactNode;
}

/** Values lead, labels follow. Used by every chart's hover layer. */
export const TipBox = ({ title, rows }: { title: string; rows: TipRow[] }) => {
    return (
        <div className="pointer-events-none min-w-36 rounded-md bg-white px-3 py-2 text-[12px] text-neutral-900 shadow-lg ring-1 ring-black/10">
            <p className="mb-1 font-medium text-neutral-600">{title}</p>
            <ul className="space-y-0.5">
                {rows.map((row) => (
                    <li key={row.label} className="flex items-center gap-2">
                        {row.key}
                        <span className="font-semibold tabular-nums">{row.value}</span>
                        <span className="text-neutral-600">{row.label}</span>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export interface HoverState {
    x: number;
    y: number;
    content: ReactNode;
}

/** An HTML tooltip for the hand-drawn charts, kept inside the chart box. */
export const FloatingTip = ({ hover, width }: { hover: HoverState | null; width: number }) => {
    if (!hover) {
        return null;
    }

    const flip = hover.x > width / 2;

    return (
        <div
            data-export-ignore
            className="absolute z-10"
            style={{
                top: hover.y,
                left: flip ? undefined : hover.x + 12,
                right: flip ? width - hover.x + 12 : undefined,
                transform: "translateY(-50%)",
            }}
        >
            {hover.content}
        </div>
    );
};
