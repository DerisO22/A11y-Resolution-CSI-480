export const DASH = "—";

export const pct = (value: number | null | undefined): string => {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return DASH;
    }

    return `${Math.round(value * 100)}%`;
};

/** Percentage-point difference, signed: +12 pts. */
export const pts = (value: number | null | undefined): string => {
    if (value === null || value === undefined || Number.isNaN(value)) {
        return DASH;
    }

    const rounded = Math.round(value * 100);
    if (rounded === 0) {
        return "0 pts";
    }

    return `${rounded > 0 ? "+" : "−"}${Math.abs(rounded)} pts`;
};

export const minutes = (ms: number | null | undefined): string => {
    if (ms === null || ms === undefined) {
        return DASH;
    }

    return (ms / 60000).toFixed(1);
};

export const compact = (value: number | null | undefined): string => {
    if (value === null || value === undefined) {
        return DASH;
    }

    if (Math.abs(value) >= 1000) {
        return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}K`;
    }

    return String(Math.round(value));
};

export const signed = (value: number | null | undefined, digits = 1): string => {
    if (value === null || value === undefined) {
        return DASH;
    }

    const text = Math.abs(value).toFixed(digits);
    if (Number(text) === 0) {
        return text;
    }

    return `${value > 0 ? "+" : "−"}${text}`;
};

export const plural = (count: number, word: string, pluralWord = `${word}s`): string => {
    return `${count} ${count === 1 ? word : pluralWord}`;
};
