import { useEffect, useRef, useState } from "react";

export const useElementSize = <T extends HTMLElement>() => {
    const ref = useRef<T>(null);
    const [size, setSize] = useState({ width: 0, height: 0 });

    useEffect(() => {
        const element = ref.current;
        if (!element) {
            return;
        }

        const observer = new ResizeObserver(([entry]) => {
            setSize({ width: entry.contentRect.width, height: entry.contentRect.height });
        });
        observer.observe(element);

        return () => {
            observer.disconnect();
        };
    }, []);

    return { ref, ...size };
};

export const axisTick = (ink: string) => {
    return { fill: ink, fontSize: 11 };
};

export const PERCENT_TICKS = [0, 0.25, 0.5, 0.75, 1];

export const percentTick = (value: number): string => {
    return `${Math.round(value * 100)}%`;
};

/** Rough width of a label column for 12px Inter, so long model names aren't clipped. */
export const labelWidthFor = (labels: string[], max = 170): number => {
    const longest = Math.max(0, ...labels.map((label) => label.length));
    return Math.min(max, Math.max(64, Math.ceil(longest * 6.7) + 14));
};

/** Round tick values (steps of 1, 2, 2.5 or 5 × 10^n) covering min..max. */
export const niceTicks = (min: number, max: number, count = 4): number[] => {
    const span = max - min || 1;
    const rough = span / count;
    const power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((factor) => factor * power).find((candidate) => candidate >= rough) ?? 10 * power;
    const start = Math.floor(min / step) * step;
    const ticks: number[] = [];

    for (let value = start; value < max + step - 1e-9; value += step) {
        ticks.push(Number(value.toPrecision(12)));
    }

    return ticks;
};
