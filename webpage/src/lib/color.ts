/** Small OKLab helpers for the heatmap's sequential ramp and for picking readable text on a fill. */

const toLinear = (channel: number): number => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
};

const toSrgb = (value: number): number => {
    const clamped = Math.min(1, Math.max(0, value));
    const srgb = clamped <= 0.0031308 ? clamped * 12.92 : 1.055 * clamped ** (1 / 2.4) - 0.055;
    return Math.round(srgb * 255);
};

const parseHex = (hex: string): [number, number, number] => {
    const value = hex.replace("#", "");
    return [0, 2, 4].map((offset) => parseInt(value.slice(offset, offset + 2), 16)) as [number, number, number];
};

const toOklab = (hex: string): [number, number, number] => {
    const [r, g, b] = parseHex(hex).map(toLinear);
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

    return [
        0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
        1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
        0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
    ];
};

const fromOklab = ([L, a, b]: [number, number, number]): string => {
    const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
    const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
    const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
    const rgb = [
        4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
        -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
        -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
    ];

    return `#${rgb.map((channel) => toSrgb(channel).toString(16).padStart(2, "0")).join("")}`;
};

export const mixOklab = (from: string, to: string, amount: number): string => {
    const start = toOklab(from);
    const end = toOklab(to);
    const t = Math.min(1, Math.max(0, amount));

    return fromOklab([0, 1, 2].map((index) => start[index] + (end[index] - start[index]) * t) as [number, number, number]);
};

const luminance = (hex: string): number => {
    const [r, g, b] = parseHex(hex).map(toLinear);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/** White or the card's ink, whichever reads better on the fill. */
export const textOn = (fill: string, ink: string): string => {
    const contrastWithWhite = 1.05 / (luminance(fill) + 0.05);
    const contrastWithInk = (Math.max(luminance(fill), luminance(ink)) + 0.05) / (Math.min(luminance(fill), luminance(ink)) + 0.05);

    return contrastWithWhite >= contrastWithInk ? "#ffffff" : ink;
};
