import type { Filters, RunIterationRow } from "../types";
import { plural } from "../lib/format";

export interface CardProps {
    rows: RunIterationRow[];
    filters: Filters;
}

export const afterIterations = (iteration: number): string => {
    return `after ${plural(iteration, "iteration")}`;
};

export const promptNote = (filters: Filters): string => {
    if (filters.promptType === "all") {
        return "both prompts";
    }

    return `${filters.promptType} prompt`;
};

export const runsNote = (runs: number, models: number): string => {
    return `${plural(runs, "run")} · ${plural(models, "model")}`;
};

export const NO_RUNS = "No runs match these filters.";
