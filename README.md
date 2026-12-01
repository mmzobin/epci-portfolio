# EPCI — Padel Community Platform 🎾

A full‑stack community app for an amateur padel crew, running as a **Telegram Mini App**.
Players schedule games, fill line‑ups, track a live skill rating, and run small tournaments —
all inside Telegram, with a bilingual (RU/EN) interface.

> **Live demo:** https://epci-platform.vercel.app
> Built end‑to‑end (product, frontend, backend, database and **E2E tests**) by [@mzobin](https://github.com/mmzobin).

[![E2E](https://github.com/mmzobin/epci-portfolio/actions/workflows/e2e.yml/badge.svg)](https://github.com/mmzobin/epci-portfolio/actions/workflows/e2e.yml)
[![Nightly E2E](https://github.com/mmzobin/epci-portfolio/actions/workflows/nightly-e2e.yml/badge.svg)](https://github.com/mmzobin/epci-portfolio/actions/workflows/nightly-e2e.yml)
[![Test report](https://img.shields.io/badge/test%20report-live-2ea44f)](https://mmzobin.github.io/epci-portfolio/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

📊 **Live Playwright report:** https://mmzobin.github.io/epci-portfolio/ · 🧪 **Test strategy:** [`docs/qa-strategy.md`](docs/qa-strategy.md) · [coverage matrix](docs/test-coverage.md)

<img width="1058" height="925" alt="app-home" src="https://github.com/user-attachments/assets/d7bd9088-bdd4-4f8f-8e11-56a73e6a9cb2" />

---

## What it does

- **Game scheduling** — create games, join, waitlists, member "+1" guests, and a level‑based eligibility filter.
- **Court‑booking hand‑off** — deep‑links to the club's booking system (Lazuz) and tracks "court booked".
- **Skill rating (ELO‑style)** — ranked casual matches update a per‑player rating with a provisional period for new players; results are confirmed by all participants before they count.
- **Level‑assessment survey** — a weighted questionnaire that seeds a player's starting rating, with anti‑inflation safeguards.
- **Tournaments** — Americano and fixed‑pairs formats with automatic pairing and results.
- **Live leaderboard** — ranking by game rating with weekly movement.
- **Telegram notifications** — targeted DMs (game filled, court booked) and group announcements, designed to minimise spam.
- **Roles & i18n** — admin / organizer / player roles, full RU/EN localisation.

  <img width="1063" height="794" alt="app-match" src="https://github.com/user-attachments/assets/86f47b7f-93af-40d3-844e-634f1b3f776a" />

## Tech stack

| Layer | Tech |
|---|---|
| Framework | Next.js 14 (App Router, Server Actions) |
| Language | TypeScript |
| Database | PostgreSQL (Supabase) via Prisma ORM |
| Styling | Tailwind CSS · dark "bento" design system (tokens in `lib/brand.ts`, components in `app/globals.css`) |
| Platform | Telegram Mini App + responsive web |
| Hosting | Vercel |
| Testing | Playwright (end‑to‑end) |

## Testing — the part I focused on

End‑to‑end coverage with **Playwright**, structured for maintainability:

- **Page Object Model** — UI interactions live in page objects (`tests/pages/`), so specs read like user stories and selectors change in one place.
- **Isolated fixtures** — deterministic seed data (`tests/data/`) and a guarded test‑database reset, so runs are repeatable and never touch production.
- **CI-safe parallelism** — Playwright shards run in separate GitHub Actions jobs, each with its own PostgreSQL service, so reset-based tests never share mutable state.
- **Nightly and post-deploy coverage** — full regression runs nightly on isolated test databases, while production deploys run a read-only smoke suite with no reset, seed or migrations.
- **Realistic flows covered** — registration + level assessment, authentication, matchmaking (join / waitlist / full), organizer management (create, edit, complete, cancel, mark paid / no‑show), rating eligibility, and responsive layouts across devices.
- **Negative & edge cases** — e.g. joining an expired game, completing the wrong status, level‑range mismatches, duplicate players in a ranked round.

  <img width="1018" height="2615" alt="test-report" src="https://github.com/user-attachments/assets/fdc6df87-76da-4e27-9145-e8209b43501c" />

  <img width="1272" height="798" alt="trace" src="https://github.com/user-attachments/assets/70c23563-4284-4a23-9744-5b61b9b33eb5" />


Run the suite:

```bash
npm install
npx playwright install --with-deps
npm run db:push        # apply schema to the test database
npm run test:e2e       # run all E2E tests
npm run test:e2e:smoke # run tagged smoke tests
npx playwright test --ui   # interactive runner
```

See [`docs/qa-strategy.md`](docs/qa-strategy.md) for the CI/CD test strategy.

## AI-assisted QA pipeline

The regression suite is wired into a reporting and triage loop where an AI agent (Claude Code)
does the first pass on failures and a human reviews every outcome.

```mermaid
flowchart LR
  A[Nightly regression<br/>4 shards, Playwright Docker image] --> B[Allure results<br/>merged report]
  A --> C[Qase test run<br/>one run for all shards]
  B --> D[Agent: triage-regression skill]
  D -->|test bug| E[PR with fix<br/>human review]
  D -->|product bug| F[Bug in Jira<br/>label needs-triage]
  D -->|flaky / environment| G[Triage report]
```

- **Project memory for agents** — [`CLAUDE.md`](CLAUDE.md) describes the stack, test architecture,
  fixtures, tags, CI and the rules an agent must follow, so every session starts with full context
  instead of re-exploring the repo.
- **Reporting** — every nightly run creates a single [Qase](https://qase.io) test run shared by all
  shards, and produces a merged Allure report (artifacts kept 14 days). The Qase link is written to
  the job summary.
- **Triage skill** — [`.claude/skills/triage-regression`](.claude/skills/triage-regression/SKILL.md):
  download the Allure results of the latest nightly, summarise failures
  ([`scripts/allure-failures.mjs`](scripts/allure-failures.mjs)), classify each one
  (flaky / environment / test bug / product bug), reproduce, then open a PR for test fixes and file
  product bugs in Jira.
- **Guardrails** — the agent works on a branch and never pushes to `main`; it may not change an
  expected value to make a test green, add `skip`/`fixme` or raise timeouts silently, or run
  anything against production. Duplicate failures with one root cause become one ticket.

## Architecture highlights

- **Server Actions + server components** for data flow, with redirect‑based error handling.
- **Pure, unit‑testable domain logic** — e.g. the rating engine (`lib/rating.ts`) is a dependency‑free module, validated against real match data.
- **Derived match status** — game state (open / full / expired / completed) is computed from the clock at read time, not just stored, keeping the UI always correct.
- **Single source of truth for rating** — one `effectiveRating` drives the leaderboard, profile and game eligibility; the assessment "level" is a derived band.

## Running locally

```bash
git clone https://github.com/mmzobin/epci-portfolio.git
cd epci-padel-community
npm install
cp .env.example .env        # fill in your own DATABASE_URL etc.
npx prisma generate
npm run dev
```

> Note: this is a portfolio copy. Secrets are not included — provide your own database and (optional) Telegram bot credentials via environment variables.

## What I implemented

- Designing a **fair rating system** for a small community: balancing convergence speed (K‑factor, provisional period) against the "feel" of per‑match swings, and preventing self‑rating inflation.
- Keeping **E2E tests reliable** with the Page Object Model and isolated, anonymised fixtures.
- Shipping a real product on Telegram's Mini App platform, including auth, notifications and deep‑link integrations.

## License

MIT — see [LICENSE](LICENSE).
