const base = {
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 2,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
};

export const CopyIcon = () => {
    return (
        <svg {...base}>
            <rect x="9" y="9" width="12" height="12" rx="2" />
            <path d="M5 15V5a2 2 0 0 1 2-2h10" />
        </svg>
    );
};

export const DownloadIcon = () => {
    return (
        <svg {...base}>
            <path d="M12 4v11" />
            <path d="m7 10 5 5 5-5" />
            <path d="M5 20h14" />
        </svg>
    );
};

export const CheckIcon = () => {
    return (
        <svg {...base}>
            <path d="m5 12 5 5L20 7" />
        </svg>
    );
};

export const TableIcon = () => {
    return (
        <svg {...base}>
            <rect x="3" y="4" width="18" height="16" rx="2" />
            <path d="M3 10h18M3 15h18M9 4v16" />
        </svg>
    );
};

export const ChartIcon = () => {
    return (
        <svg {...base}>
            <path d="M4 20V10M10 20V4M16 20v-7M22 20H2" />
        </svg>
    );
};
