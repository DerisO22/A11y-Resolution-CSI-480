export interface AnnotationViolation {
    id: string;
    description: string;
    wcag: string[];
    axeRule: string | null;
    detectedBy: string;
    check: string | null;
    states: string[];
    note?: string;
}

export interface Annotation {
    id: string;
    category: "clean" | "unclean";
    componentType: string;
    source: string;
    usageContext: string;
    files: {
        original: string;
        working: string;
        stories: string;
    };
    storyTitle: string;
    states: string[];
    checks: string[];
    contract: {
        export: string;
        props: string[];
        testIds: string[];
    };
    /** Empty for clean components. */
    violations: AnnotationViolation[];
}
