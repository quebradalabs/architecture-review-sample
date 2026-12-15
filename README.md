# Architecture review: a sample

This repository shows what a **Quebrada Labs standard architecture and code review** delivers, end to end, on an app that can be published in full.

- **[The report (PDF)](report/report.pdf)**: 14 pages, 12 findings, a plan and the method.
- **`app/`**: Marlow, a client portal for architecture studios. An AI coding agent built it in one session from the brief in [`docs/founder-brief.md`](docs/founder-brief.md). It is committed exactly as generated (`be118f0`), which is the revision the report reviews.
- **`tools/`**: the scripts that reproduce the findings against the running app.
- **`evidence/`**: their output, plus the type check, dependency audit and static analysis results.
- **`report/`**: the report source in Markdown and the build script that turns it into the PDF.

The studios, people and data in the app are fictional.

## Reproduce the findings

```bash
cd app && pnpm install && pnpm build && PORT=3410 pnpm start   # in one terminal
uv run --no-project --with playwright python tools/probe.py http://localhost:3410 evidence
uv run --no-project --with playwright python tools/probe_race.py http://localhost:3410 8
cd app && pnpm db:reset                                         # the probes change data
```

## Rebuild the report

```bash
uv run --no-project --with markdown --with playwright python report/build.py
```

Fonts: Bricolage Grotesque, Inter and JetBrains Mono, all under the SIL Open Font License (licences in `report/assets/fonts/`).
