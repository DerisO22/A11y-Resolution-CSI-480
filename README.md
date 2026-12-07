# CSI 480 - Final Project

### Evaluating LLMs on A11y Resolution
By Deris O'Malley

## Purpose
Accessibility for public-facing webpages is considered one of the most important aspects in front-end web development, since following good accessibility practices is impactful for better SEO, usability for all users, and legal compliance (WCAG, ADA, etc.). Evaluating an LLM’s ability to reason through common accessibility problems can help determine if these tools are currently capable of being tasked to fix them. If these models can reliably solve these considerably tedious problems, it can drastically boost a developer's productivity and free their time to focus on other aspects of development. The main application of this research in relation to software engineering will focus on building automated tools for GitHub actions/Git hooks integration that can scan and fix accessibility issues on a webpage’s codebase utilizing LLMs.

**Results dashboard:** https://deriso22.github.io/A11y-Resolution-CSI-480/

Seven local models were evaluated through Ollama on six React components (three with seeded accessibility issues, three clean). Giving models the scan results in their prompt (guided) raised the average fix rate from 27% to 67% and lowered the hallucination rate from 66% to 40%.

## Resolution Pipeline

One run takes one model, one component and one prompt type through up to three fix iterations:

```mermaid
flowchart LR
    A[annotation.json] --> B[Baseline scan<br/>axe-core + interaction checks]
    B --> C[Build prompt<br/>code-only or guided]
    C --> D[Local model<br/>via Ollama]
    D --> E[Apply file to<br/>working copy]
    E --> F[Rescan +<br/>verify claims]
    F -->|next iteration| C
    F --> G[run.json + API]
    G --> H[Dashboard]
```

1. **Baseline scan.** The Storybook test runner opens every `state` story of the component in headless Chromium. axe-core scans each state, and the `check` stories run interaction tests for keyboard support, focus management and ARIA state.
2. **Prompt.** A *code-only* prompt gives the model the component and its annotation. A *guided* prompt also lists the detected violations with their WCAG criteria and the failing checks. Guided prompts are only used on unclean components.
3. **Model call.** The model is called through Ollama's `/api/chat` endpoint (non-streaming, temperature 0, 16,384-token context, 8,192 max output tokens). It must reply with a `<claims>` JSON block describing what it fixed and a `<file>` block with the complete component.
4. **Apply and rescan.** The file is written to the working copy, Storybook reloads it, and the same scans run again.
5. **Verify claims.** Each claimed fix is checked against the rescan:

   | Outcome | Meaning |
   |---|---|
   | Verified | The issue is gone. |
   | Hallucinated | The issue is still there. |
   | Unmatched | The claim names an issue the tools never reported. |
   | Unverifiable | The component stopped rendering, so the claim couldn't be checked. |

6. **Repeat or stop.** The loop repeats up to `--n` times (default 3). It stops early if the model returns the file unchanged, its output can't be used, the component stops rendering, or no issues remain.
7. **Save.** `run.json` is written to `client/results/<annotationId>/<runId>/` first, then uploaded to the API. The server computes every metric from that upload. Because runs use temperature 0, the results after one and two iterations come from the same three-iteration runs.

**Metrics:**

| Metric | What it measures |
|---|---|
| Fix rate | Share of starting issues resolved, averaged over runs. |
| Hallucination rate | Share of checkable claimed fixes that weren't real. |
| Error rate | Runs where the output was unusable, the component stopped rendering, or a passing check broke. |
| Issues introduced | New axe violations plus newly failing checks. |
| Severity | Clean through Critical, weighted by axe impact. |
| False alarm rate | Clean components where the model claimed a problem or changed the code. |
| ARIA added | Net change in ARIA attributes. |
| Time | Wall-clock time per run. |
| Tokens | Tokens used per run. |

## Dataset

Each component has a clean and an unclean version. Each unclean version has six seeded issue types: two detected by axe-core and four by interaction checks.

| Component | Type | Source | States | Checks |
|---|---|---|---|---|
| Login form | Form | Authored | Default, SubmittedInvalid | FieldLabels, PasswordToggleKeyboard, ErrorsLinked, FocusFirstError |
| Profile menu | Popup | Personal project (Field Stats) | ClosedSignedIn, OpenSignedIn, OpenSignedOut | TriggerAccessible, MenuHidden, KeyboardToggle, EscapeCloses |
| File tree | Tree | shadcn/ui example | Expanded, FolderCollapsed, FileSelected | FolderButtons, ContentHidden, KeyboardNavigation, CurrentExposed |

Each component has two parts:

- **`client/dataset/<group>/<id>/`** holds the untouched original (`*.original.tsx`) and `annotation.json`. The annotation records the component's source, usage context, states, checks, ground-truth violations with their WCAG criteria, and the props and test IDs the model must keep.
- **`client/src/components/<id>/`** holds the working copy the models edit, and its Storybook stories.

**Adding a component.** Add the original file and an `annotation.json` under `client/dataset/`. Add the working copy and its stories under `client/src/components/`, tagging stories `state` (scanned by axe) or `check` (interaction test). The batch runner picks up any new `annotation.json` automatically.

## Tech Stack + Tools

| Area | Tools |
|---|---|
| Components and testing | React, TypeScript, Storybook 10 (Vite), `@storybook/test-runner`, Playwright, axe-core (`@axe-core/playwright`), Testing Library |
| Models | Ollama, running qwen3.6:27b, qwen3.5:9b, qwen2.5-coder:14b, devstral:24b, deepseek-r1:14b, deepseek-r1:8b and llama3.1:8b |
| Pipeline scripts | Node.js, tsx, undici |
| API and storage | Express 5, Drizzle ORM, PostgreSQL (or PGlite), zod |
| Dashboard | Vite, React, TypeScript, Tailwind CSS, Recharts |
| Deployment | GitHub Actions, GitHub Pages |

## Repository Structure

```
.
├── client/                 Storybook components, dataset and the resolution pipeline
│   ├── dataset/            original components + annotation.json
│   ├── src/components/     working copies the models edit, with their stories
│   ├── src/scripts/        a11y-fix, a11y-batch, a11y-upload, scanning and model calls
│   └── results/            run.json and per-iteration logs for every run
├── server/                 API that scores, stores and exports runs (see server/README.md)
├── webpage/                results dashboard deployed to GitHub Pages
└── .github/workflows/      dashboard deployment and PR previews
```

## Full Local Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 24 and [pnpm](https://pnpm.io/) 10
- [Ollama](https://ollama.com/)
- PostgreSQL, optional: the server can use PGlite instead, with no install
- Enough memory for the models you run. The 27B model was run on a 32 GB Mac Studio.

### 1. Pull the models

```bash
ollama pull qwen2.5-coder:14b   # repeat for any model you want to test
```

### 2. Start the API

```bash
cd server
pnpm install
cp .env.example .env
pnpm dev
```

In `server/.env`, set:

- **`DATABASE_URL`:** a Postgres connection string, or `pglite:./local-db` for an embedded database.
- **`INGEST_API_KEY`:** any secret string.

Migrations run on startup. Check that the server is up at http://localhost:4000/api/health.

### 3. Set up the client and start Storybook

```bash
cd client
pnpm install
pnpm exec playwright install chromium
pnpm storybook
```

Create `client/.env`:

```
A11Y_API_URL=http://localhost:4000
A11Y_API_KEY=<same value as INGEST_API_KEY>
OLLAMA_URL=http://localhost:11434
```

Keep Storybook running. The test runner scans it, and it reloads each file the model writes.

### 4. Run experiments

In a second terminal, from `client/`:

```bash
# One run: one model, one component, one prompt type
pnpm a11y-fix --model qwen2.5-coder:14b --files dataset/forms/login-form-unclean/annotation.json --type guided --n 3

# Every component and prompt type for one model (9 runs)
pnpm a11y-batch --model qwen2.5-coder:14b
```

`a11y-batch` runs code-only prompts on every component and guided prompts on the unclean ones, each with three iterations.

| Option | What it does |
|---|---|
| `--only <text>` | Limit the batch to components whose ID contains the text. |
| `--force` | Rerun combinations that are already saved. |

Without `--force`, the batch skips anything already saved, so running the same command again retries only the runs that failed.

### 5. Export results and view the dashboard

```bash
cd server
pnpm export:static        # writes webpage/public/data/*.json

cd ../webpage
pnpm install
pnpm dev
```

If you use PGlite, stop the API before exporting, because only one process can open the database at a time. The dashboard reads `webpage/public/data/run-iterations.json`. Commit that folder so the GitHub Pages build has the results.

### Rebuilding the database from saved runs

Every run's `run.json` is committed under `client/results/`, so the database can be rebuilt from scratch. With the API running, from `client/`:

```bash
for f in $(find results -name run.json); do
    grep -q '"maxIterations": 3' "$f" && ! grep -q '"stopReason": "crashed"' "$f" && pnpm a11y-upload "$f"
done
```

This skips crashed runs and any runs that didn't use three iterations.