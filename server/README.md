# a11y results server

Express 5 + Drizzle + Postgres API that stores every `a11y-fix` run, scores it, and serves the metrics for the visualization site.

```
src/
  routes/        URL → controller (plus auth/validation middleware on writes)
  controllers/   parse the request, call a service, send the response
  services/      runs.service (ingest, queries), metrics.service (aggregations), scoring.service (metric definitions)
  validation/    zod schemas for the run payload and query strings
  db/            Drizzle schema and connection (Postgres or PGlite)
  config/        env and API pricing
```

## Setup

```bash
cd server
pnpm install
cp .env.example .env      # set INGEST_API_KEY to any secret string
pnpm dev                  # applies migrations, then serves http://localhost:4000/api
```

`DATABASE_URL=pglite:./.pglite` (the default in `.env.example`) stores Postgres in a local folder with nothing to install. To use a real Postgres instead, run `docker compose up -d` and set `DATABASE_URL=postgres://a11y:a11y@localhost:5432/a11y`. Migrations in `./drizzle` are applied automatically on startup. After changing `src/db/schema.ts`, run `pnpm db:generate`.

In `client/.env`, add:

```
A11Y_API_URL=http://localhost:4000
A11Y_API_KEY=<same value as INGEST_API_KEY>
```

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| GET | `/api/health` | Health check |
| POST | `/api/runs` | Store a run (needs `x-api-key`). The pipeline calls this. |
| DELETE | `/api/runs/:runId` | Remove a run (needs `x-api-key`) |
| GET | `/api/runs` | Runs with their summary metrics, newest first |
| GET | `/api/runs/:runId` | One run with every iteration, finding and claim |
| GET | `/api/metrics/summary?groupBy=model,promptType` | Aggregated metrics per group |
| GET | `/api/metrics/iterations` | Average remaining issues per iteration (convergence over N) |
| GET | `/api/metrics/unresolved` | Rules and checks most often left unfixed, per model |
| GET | `/api/metrics/filters` | Distinct models, prompt types, components for dropdowns |

All GET endpoints except `/filters` and `/runs/:runId` accept the filters `model`, `promptType`, `annotationId`, `category`, `componentType` and `provider`. `groupBy` accepts any comma-separated combination of those field names.

## How the metrics are defined

An **issue** is an axe rule failing in a state that rendered (`axe:<rule>@<state>`) or a check story that failed (`check:<name>`).

- **Fix rate**: baseline issues that are gone in the run's final scan, divided by baseline issues. An axe issue only counts as fixed if its state still renders; a check only counts if it now passes. `null` for clean components.
- **New issues**: axe issues in the final scan that weren't in the baseline. `newAriaViolations` counts the ones whose rule starts with `aria-`.
- **Hallucination rate**: of the claims marked `"fixed"` that can be checked, the share where an issue they refer to is still reported. A claim refers to issues through its `finding` (axe rule or check name) or, failing that, overlapping WCAG criteria. Checks borrow WCAG criteria from the annotation's ground truth. Claiming fixes while returning the file unchanged counts as hallucinated. Claims that match no reported issue are counted separately as `unmatched`, and claims on a component that stopped rendering as `unverifiable`.
- **Error rate**: share of runs with an error: `render_error` (the component stopped rendering), `model_error` (unusable output: missing tags, cut off, or Ollama failed) or `regression` (a check that passed at baseline fails at the end).
- **False alarm rate**: clean components only. A run is a false alarm if the model reported any issue or changed the code.
- **Time**: total run time plus baseline scan, model generation, apply (write + Vite settle) and rescan time.
- **Tokens / cost**: prompt and output tokens. Cost is 0 for Ollama, and for API models is calculated from `src/config/pricing.ts` when data is read (`null` until you add a price).
- **ARIA attributes added**: net change in `aria-*` and `role` attributes between the input and output code of each applied iteration.

## GitHub Pages

GitHub Pages only serves static files, so the deployed site can't call this API unless you host it somewhere (with a hosted Postgres) and add the Pages origin to `CORS_ORIGIN`. The simpler option:

```bash
pnpm export:static --out ../client/public/data
```

This writes the same data the GET endpoints return as JSON files (`summary-by-model.json`, `iterations.json`, and so on). Build the site against those files and rerun the export whenever you have new results.
