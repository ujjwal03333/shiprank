# ShipRank

ShipRank scans a codebase that was built with an AI coding tool (Cursor, Bolt, Lovable, Replit, v0, Claude Code and others) and grades how ready it is to ship. It checks security, accessibility, performance, data handling and other areas, and for each failure it gives the file, the reason, and a fix prompt you can paste back into your agent.

I built it because AI tools get an app to "it runs" quickly, but they regularly leave out things like auth rate limits, security headers, labelled inputs and secrets handling. ShipRank turns that gap into a list you can check and gate on in CI.

## How it works

```
                ┌──────────────────────────────────────────┐
  your repo ──▶ │ @shiprank/engine                          │
                │  profiler → checks → score → fingerprint │──▶ report / AGENTS.md
                │  → remediation plan                       │
                └──────────────────────────────────────────┘
                     ▲             ▲              ▲
             packages/cli    packages/mcp     apps/web
            (npx shiprank)  (MCP tools for   (upload, report pages,
                            Claude/Cursor)    leaderboard, compile API)
```

There is a single implementation of "what counts as a finding": `@shiprank/engine`. The CLI, the MCP server and the web app all call it and never reimplement checks.

- **Engine** (`packages/engine`)
  - Walks the tree into a `CodeProfile`.
  - Runs pure-function checks `(profile) => CheckResult` grouped into stations: security, accessibility, performance, growth, quality, architecture, data, compliance and infrastructure.
  - Scores the results and fingerprints which AI platform produced the code.
  - Builds a remediation plan and an `AGENTS.md` / `.cursorrules` file.
  - Checks with no real heuristic yet are kept at confidence 0 and excluded from scoring rather than counted as passes.
- **CLI** (`packages/cli`, published as `shiprank`)
  - `npx shiprank [dir]` prints the report. `--json` dumps it, `--rules` prints agent rules, and `--ci --threshold <n>` exits 1 below a score.
  - `--upload` posts the result to the web app.
- **MCP server** (`packages/mcp`): a stdio server exposing `shiprank_scan`, `shiprank_check_diff` and `shiprank_get_rules`, so an agent can check its own work before it says it is done.
- **Compile** (`packages/compile`)
  - Rewrites a loose "vibe" prompt into a structured brief (STACK / BUILD / CONSTRAINTS / OUTPUT) using the Anthropic API.
  - The model's CONSTRAINTS section is not trusted. It is replaced with constraints from a stack-aware catalog in code.
  - If the API call fails, it falls back to a deterministic brief.
- **Web** (`apps/web`)
  - Next.js App Router.
  - Covers scan ingestion with signed attestations, report pages, the public board, the compile page, and Stripe-gated detail.
  - Data is stored in Supabase.
- **Database** (`packages/database`): Supabase SQL migrations, shared types and `scoreToGrade()`.

## Run it

Requires Node 20+ and pnpm 9 (`packageManager` pins 9.15.0; `corepack pnpm@9.15.0` works).

```sh
pnpm install
pnpm test          # engine, cli, compile, mcp and web unit tests
pnpm typecheck
pnpm lint
pnpm build

# scan a project with the local CLI build
node packages/cli/dist/bin.js path/to/project
```

The web app needs Supabase credentials. Copy `.env.example` to `apps/web/.env.local` and fill it in; never commit real values. `ANTHROPIC_API_KEY` is optional. Without it, compile uses its deterministic fallback.

Use it as a GitHub check by pasting this into `.github/workflows/ship-license.yml` in your repo (`npx shiprank` exits 1 when the verdict is Hold). A longer version that also links the report card in the job summary is in [`.github/workflows/ship-license.example.yml`](.github/workflows/ship-license.example.yml); it is disabled on this repo.

```yaml
name: Ship License
on:
  pull_request:
  push:
jobs:
  ship-license:
    name: Ship License
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - name: Ship License
        run: npx --yes shiprank
```

## Status

- Working: `pnpm test` runs 675 unit tests across engine (388), web (188), CLI (61), compile (33) and MCP (5), all passing; one compile test that calls the live Anthropic API is skipped without a key. CI runs lint, typecheck, test and build. The web app is deployed on Vercel at https://shiprank-web-cqm7.vercel.app.
- Heuristic, not proof: checks are static pattern checks over source files. A pass means the pattern wasn't found, not that the app is secure.
- Some checks are still stubs (confidence 0). They're listed as not implemented and excluded from the score.
- Payments (Stripe) and regression emails (Resend) exist in code but are optional and off without keys.

## Repo layout

```
apps/web                    Next.js app (reports, board, APIs)
packages/engine             profiler, checks, scoring, fingerprint, remediation
packages/cli                `npx shiprank`
packages/mcp                MCP server
packages/compile            prompt compiler + stack constraints
packages/database           Supabase migrations + shared types
packages/ui                 design tokens
packages/config-typescript  shared strict tsconfig
docs/                       architecture notes
scripts/                    production verify + seeding scripts
```

`docs/ARCHITECTURE-NOTES.md` is the detailed internal guide. ShipRank was built with help from AI coding assistants; the prompt files used during development are in the git history (removed from the tree in the cleanup commit).

## Deploy (Vercel)

Set the Root Directory to `apps/web`; its `vercel.json` installs and builds from the monorepo root. Required env vars are `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `NEXT_PUBLIC_APP_URL`. Optional ones are `ANTHROPIC_API_KEY`, `UPSTASH_*`, `ATTESTATION_SECRET`, `STRIPE_*`, `RESEND_API_KEY`, `CRON_SECRET` and `GITHUB_TOKEN`. Apply the migrations in `packages/database/supabase/migrations/` before first use.
