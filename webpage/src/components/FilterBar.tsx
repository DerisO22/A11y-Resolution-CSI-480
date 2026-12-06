import { TARGET_ITERATIONS } from "../config";
import type { Filters, IterationChoice, PromptChoice } from "../types";

interface FilterBarProps {
    filters: Filters;
    onChange: (filters: Filters) => void;
}

interface Option<T> {
    value: T;
    label: string;
}

const ITERATION_OPTIONS: Option<IterationChoice>[] = Array.from({ length: TARGET_ITERATIONS }, (_, index) => {
    const value = (index + 1) as IterationChoice;
    return { value, label: String(value) };
});

const PROMPT_OPTIONS: Option<PromptChoice>[] = [
    { value: "all", label: "Both" },
    { value: "code-only", label: "Code-only" },
    { value: "guided", label: "Guided" },
];

const Segmented = <T extends string | number>({
    name,
    legend,
    options,
    value,
    onChange,
}: {
    name: string;
    legend: string;
    options: Option<T>[];
    value: T;
    onChange: (value: T) => void;
}) => {
    return (
        <fieldset className="flex items-center gap-3">
            <legend className="sr-only">{legend}</legend>
            <span aria-hidden="true" className="text-[12px] font-semibold tracking-[0.1em] uppercase">
                {legend}
            </span>
            <div className="flex rounded-full bg-white/60 p-1 ring-1 ring-black/5">
                {options.map((option) => (
                    <label
                        key={option.value}
                        className="cursor-pointer rounded-full px-3.5 py-1.5 text-[13px] font-medium transition has-checked:bg-[#0f1a14] has-checked:text-white has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#0f1a14]"
                    >
                        <input
                            type="radio"
                            name={name}
                            value={String(option.value)}
                            checked={option.value === value}
                            onChange={() => onChange(option.value)}
                            className="sr-only"
                        />
                        {option.label}
                    </label>
                ))}
            </div>
        </fieldset>
    );
};

export const FilterBar = ({ filters, onChange }: FilterBarProps) => {
    return (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
            <Segmented
                name="iteration"
                legend="Iterations allowed"
                options={ITERATION_OPTIONS}
                value={filters.iteration}
                onChange={(iteration) => onChange({ ...filters, iteration })}
            />
            <Segmented
                name="prompt"
                legend="Prompt"
                options={PROMPT_OPTIONS}
                value={filters.promptType}
                onChange={(promptType) => onChange({ ...filters, promptType })}
            />
        </div>
    );
};
