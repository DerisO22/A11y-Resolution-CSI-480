import { useRef, useState, type CSSProperties, type ReactNode } from "react";

import { copyCardImage, downloadCardImage } from "../lib/exportImage";
import { TONES, type ToneName } from "../lib/tones";
import type { TableData } from "../types";
import { ChartIcon, CheckIcon, CopyIcon, DownloadIcon, TableIcon } from "./icons";

export interface LegendItem {
    label: string;
    swatch: ReactNode;
}

interface StatCardProps {
    tone: ToneName;
    label: string;
    hero: string;
    unit?: string;
    description: ReactNode;
    note: string;
    fileName: string;
    table: TableData;
    legend?: LegendItem[];
    empty?: string | null;
    wide?: boolean;
    children: ReactNode;
}

type CopyState = "idle" | "working" | "copied" | "downloaded" | "failed";

const COPY_LABELS: Record<CopyState, string> = {
    idle: "Copy image",
    working: "Copying…",
    copied: "Copied",
    downloaded: "Saved PNG",
    failed: "Couldn't copy",
};

export const StatCard = ({ tone, label, hero, unit, description, note, fileName, table, legend, empty, wide, children }: StatCardProps) => {
    const colors = TONES[tone];
    const cardRef = useRef<HTMLElement>(null);
    const [showTable, setShowTable] = useState(false);
    const [copyState, setCopyState] = useState<CopyState>("idle");

    const flash = (state: CopyState) => {
        setCopyState(state);
        window.setTimeout(() => setCopyState("idle"), 2000);
    };

    const handleCopy = async () => {
        if (!cardRef.current) {
            return;
        }

        setCopyState("working");
        try {
            flash(await copyCardImage(cardRef.current, fileName));
        } catch (error) {
            console.error(error);
            flash("failed");
        }
    };

    const handleDownload = async () => {
        if (!cardRef.current) {
            return;
        }

        try {
            await downloadCardImage(cardRef.current, fileName);
        } catch (error) {
            console.error(error);
            flash("failed");
        }
    };

    const style = {
        background: colors.card,
        color: colors.cardInk,
        "--pill": colors.pill,
    } as CSSProperties;

    return (
        <article ref={cardRef} style={style} className={`flex min-w-0 flex-col rounded-md p-6 ring-1 ring-black/5 ${wide ? "md:col-span-2" : ""}`}>
            <h3 className="text-[11px] font-semibold tracking-[0.12em] uppercase">{label}</h3>

            <p className="mt-3 font-serif text-[56px] leading-none font-[450] tracking-[-0.02em]">
                {hero}
                {unit && <span className="ml-1.5 text-[26px] tracking-normal">{unit}</span>}
            </p>

            <p className="mt-4 min-h-[4.65em] text-[14px] leading-[1.55]">{description}</p>

            <div className="mt-5 flex flex-1 flex-col">
                <div className="flex flex-1 flex-col rounded-md p-4 shadow-sm" style={{ background: colors.surface, color: colors.ink }}>
                    {empty ? (
                        <div className="flex h-[248px] items-center justify-center px-6 text-center text-[13px]" style={{ color: colors.muted }}>
                            {empty}
                        </div>
                    ) : showTable ? (
                        <DataTable table={table} />
                    ) : (
                        <>
                            <div className="h-[248px]">{children}</div>
                            {legend && legend.length > 0 && <Legend items={legend} />}
                        </>
                    )}
                </div>
            </div>

            <p className="mt-5 text-[11px] leading-snug">{note}</p>

            <footer data-export-ignore className="mt-4 flex items-center justify-end gap-2">
                <button
                    type="button"
                    onClick={() => setShowTable((visible) => !visible)}
                    disabled={Boolean(empty)}
                    aria-pressed={showTable}
                    className="flex size-9 items-center justify-center rounded-full bg-(--pill) shadow-sm transition hover:brightness-95 disabled:opacity-50"
                    aria-label={showTable ? "Show chart" : "Show table"}
                    title={showTable ? "Show chart" : "Show table"}
                >
                    {showTable ? <ChartIcon /> : <TableIcon />}
                </button>
                <button
                    type="button"
                    onClick={handleDownload}
                    className="flex size-9 items-center justify-center rounded-full bg-(--pill) shadow-sm transition hover:brightness-95"
                    aria-label="Download as PNG"
                    title="Download as PNG"
                >
                    <DownloadIcon />
                </button>
                <button
                    type="button"
                    onClick={handleCopy}
                    disabled={copyState === "working"}
                    className="flex h-9 items-center gap-2 rounded-full bg-(--pill) px-4 text-[13px] font-medium shadow-sm transition hover:brightness-95"
                >
                    <span aria-live="polite">{COPY_LABELS[copyState]}</span>
                    {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}
                </button>
            </footer>
        </article>
    );
};

const Legend = ({ items }: { items: LegendItem[] }) => {
    return (
        <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
            {items.map((item) => (
                <li key={item.label} className="flex items-center gap-1.5">
                    {item.swatch}
                    {item.label}
                </li>
            ))}
        </ul>
    );
};

export const Swatch = ({ color, outline }: { color: string; outline?: string }) => {
    return (
        <span
            aria-hidden="true"
            className="inline-block size-3 shrink-0 rounded-[3px]"
            style={{ background: color, boxShadow: outline ? `inset 0 0 0 1.5px ${outline}` : undefined }}
        />
    );
};

export const LineKey = ({ color, width = 2 }: { color: string; width?: number }) => {
    return <span aria-hidden="true" className="inline-block w-4 shrink-0 rounded-full" style={{ height: width, background: color }} />;
};

export const DotKey = ({ fill, stroke }: { fill: string; stroke?: string }) => {
    return (
        <span
            aria-hidden="true"
            className="inline-block size-3 shrink-0 rounded-full"
            style={{ background: fill, boxShadow: stroke ? `inset 0 0 0 1.5px ${stroke}` : undefined }}
        />
    );
};

const DataTable = ({ table }: { table: TableData }) => {
    return (
        <div className="min-h-[248px]">
            <table className="w-full text-left text-[12px] tabular-nums">
                <thead>
                    <tr className="border-b border-neutral-300">
                        {table.columns.map((column) => (
                            <th key={column} scope="col" className="px-2.5 py-2 font-semibold">
                                {column}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {table.rows.map((row, rowIndex) => (
                        <tr key={rowIndex} className="border-b border-neutral-200 last:border-0">
                            {row.map((cell, cellIndex) => (
                                <td key={cellIndex} className="px-2.5 py-1.5">
                                    {cell}
                                </td>
                            ))}
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
};
