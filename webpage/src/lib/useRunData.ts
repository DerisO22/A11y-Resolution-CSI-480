import { useEffect, useState } from "react";

import { TARGET_ITERATIONS } from "../config";
import type { RunIterationRow } from "../types";

type DataState =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; rows: RunIterationRow[] };

const DATA_URL = `${import.meta.env.BASE_URL}data/run-iterations.json`;

export const useRunData = (): DataState => {
    const [state, setState] = useState<DataState>({ status: "loading" });

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            try {
                const response = await fetch(DATA_URL);
                if (!response.ok) {
                    throw new Error(`data/run-iterations.json returned ${response.status}.`);
                }

                const rows = (await response.json()) as RunIterationRow[];
                if (!cancelled) {
                    setState({ status: "ready", rows: rows.filter((row) => row.maxIterations === TARGET_ITERATIONS) });
                }
            } catch (error) {
                if (!cancelled) {
                    setState({ status: "error", message: error instanceof Error ? error.message : String(error) });
                }
            }
        };

        void load();

        return () => {
            cancelled = true;
        };
    }, []);

    return state;
};
