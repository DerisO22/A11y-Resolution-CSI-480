/**
 * One hue per card, as in the reference style. The card itself is the tinted colour; charts sit on
 * a white panel inside it, drawn with darker steps of the same hue so labels stay easy to read.
 * strong/mark/mid were checked with the dataviz validator as ordinal ramps on white.
 */
export interface Tone {
    card: string;
    cardInk: string;
    pill: string;

    surface: string;
    ink: string;
    muted: string;
    grid: string;

    strong: string;
    mark: string;
    mid: string;
    soft: string;
    pale: string;
}

const chartBase = {
    surface: "#ffffff",
    ink: "#1c1c1c",
    muted: "#555555",
    grid: "#e7e7e7",
};

export const TONES = {
    sage: {
        card: "#6e9f81",
        cardInk: "#0f1a14",
        pill: "#e6f0e9",
        ...chartBase,
        strong: "#163828",
        mark: "#2e6a4b",
        mid: "#6aa583",
        soft: "#a9cdb7",
        pale: "#dcece2",
    },
    lavender: {
        card: "#ad90e7",
        cardInk: "#1a0f2e",
        pill: "#f1ebfd",
        ...chartBase,
        strong: "#2b1658",
        mark: "#5a3aa6",
        mid: "#9b82dd",
        soft: "#c8b8f0",
        pale: "#ece6fb",
    },
    peach: {
        card: "#e9b473",
        cardInk: "#2a1405",
        pill: "#fbf1e4",
        ...chartBase,
        strong: "#4a1e07",
        mark: "#a8501a",
        mid: "#e0955a",
        soft: "#efc39b",
        pale: "#fbebdc",
    },
} satisfies Record<string, Tone>;

export type ToneName = keyof typeof TONES;

/** Error kinds by severity on the peach card (validated as an ordinal ramp on white). */
export const ERROR_COLORS = {
    regression: TONES.peach.mid,
    model_error: TONES.peach.mark,
    render_error: TONES.peach.strong,
};
