import { getFontEmbedCSS, toBlob } from "html-to-image";

/** Elements marked with data-export-ignore (the card's buttons) are left out of the image. */
const keepNode = (node: Node): boolean => {
    return !(node instanceof HTMLElement && node.dataset.exportIgnore !== undefined);
};

let fontCss: Promise<string> | null = null;

/**
 * Cards in a row stretch to the tallest one. The image uses the card's own height instead,
 * without the buttons, so a short card doesn't carry blank space onto a slide.
 */
const contentHeight = (node: HTMLElement): number => {
    const ignored = [...node.querySelectorAll<HTMLElement>("[data-export-ignore]")];
    const previousAlign = node.style.alignSelf;

    node.style.alignSelf = "start";
    ignored.forEach((element) => element.style.setProperty("display", "none"));
    const height = node.offsetHeight;
    ignored.forEach((element) => element.style.removeProperty("display"));
    node.style.alignSelf = previousAlign;

    return height;
};

const renderBlob = async (node: HTMLElement): Promise<Blob> => {
    fontCss ??= getFontEmbedCSS(node);
    const height = contentHeight(node);

    const blob = await toBlob(node, {
        pixelRatio: 3,
        height,
        style: { height: `${height}px`, alignSelf: "start" },
        filter: keepNode,
        fontEmbedCSS: await fontCss,
    });
    if (!blob) {
        throw new Error("The card couldn't be drawn as an image.");
    }

    return blob;
};

export const downloadCardImage = async (node: HTMLElement, fileName: string): Promise<void> => {
    const url = URL.createObjectURL(await renderBlob(node));
    const link = document.createElement("a");
    link.href = url;
    link.download = `${fileName}.png`;
    link.click();
    URL.revokeObjectURL(url);
};

/** Copies the card as a PNG for pasting into slides. Falls back to a download where the clipboard can't take images. */
export const copyCardImage = async (node: HTMLElement, fileName: string): Promise<"copied" | "downloaded"> => {
    if (!navigator.clipboard?.write || typeof ClipboardItem === "undefined") {
        await downloadCardImage(node, fileName);
        return "downloaded";
    }

    await navigator.clipboard.write([new ClipboardItem({ "image/png": renderBlob(node) })]);
    return "copied";
};
