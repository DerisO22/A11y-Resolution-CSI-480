import { COMPONENT_LABELS, MODEL_LABELS } from "../config";

const sentenceCase = (text: string): string => {
    return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
};

/** "forms-login-form-unclean" -> "Login form" */
export const componentLabel = (annotationId: string): string => {
    const override = COMPONENT_LABELS[annotationId];
    if (override) {
        return override;
    }

    const withoutGroup = annotationId.split("-").slice(1).join("-");
    const withoutCategory = withoutGroup.replace(/-(un)?clean$/, "");

    return sentenceCase(withoutCategory.replaceAll("-", " "));
};

export const modelLabel = (model: string): string => {
    return MODEL_LABELS[model] ?? model;
};

/** "check:SubmittedInvalid_FocusFirstError" -> "Focus first error", "axe:label@Default" -> "axe: label" */
export const issueLabel = (kind: string, name: string): string => {
    if (kind === "check") {
        const behaviour = name.includes("_") ? name.slice(name.indexOf("_") + 1) : name;
        return sentenceCase(behaviour.replace(/([a-z0-9])([A-Z])/g, "$1 $2"));
    }

    return `axe: ${name}`;
};

/** Axe issues are grouped across states, since one code change fixes a rule everywhere. */
export const issueGroupKey = (issueKey: string): { kind: string; name: string } => {
    const [kind, rest] = issueKey.split(":");
    const name = kind === "axe" ? rest.split("@")[0] : rest;

    return { kind, name };
};
