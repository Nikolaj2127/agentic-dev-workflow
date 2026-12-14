# CLAUDE.md

Loaded into every session and every subagent, so it holds rules and pointers, not procedures or history. If you need detail, follow the pointer.

## Orientation

- `README.md` covers setup, the Neon workflow and the e2e suite. Do not restate it.
- `DESIGN.md` is the design brief (mood, colour, type, space, component rules, screenshot checks). Read it before any UI work.
- **Mockups are built in real code** (Storybook stories in `app/stories/`, `npm run storybook`), never as separate HTML. The approved mockup is the build's acceptance target: post side-by-side screenshots of mockup and result before merging a design change (`DESIGN.md`).
- `ARCHITECTURE.md` has Mermaid maps of the folders and routes, the database ERD and the sign-in flow. **Update it in the same PR** as any change to a route, API endpoint, table or column, or the session flow.
- `docs/` holds seven current files: `beta-deploy.md` (closed-beta deployment runbook), `staging.md` (staging setup and the "Deploy staging" workflow), `launch-runbook.md` (launch day), `design-patterns.md` (general design patterns and their reasoning, below `DESIGN.md`), and `owner-list.md`, `decisions.md` and `roadmap.md`, described below.
- Layout: `app/routes/` are thin React Router route modules grouped by audience (`public`, `seeker`, `recruiter`, `applications`, `files`, `admin`, `auth`, `internal`, `api`). `app/features/<feature>/` owns screens, validation and database operations. `app/shared/` holds `ui` (primitives), `layout`, `i18n`, `email`, `map` and small helpers. `app/.server/` is server-only: `db`, `adapters`, `jobs`, `auth.ts`, `env.ts`. `app/routes.ts` is the route table.
- Server-only code lives in `.server` folders or `*.server.ts` files. Never import it from client code.
- Database tables are grouped by domain in `app/.server/db/schema/`; `drizzle/` holds reviewed migrations.
- **Open work is GitHub Issues** in `Nikolaj2127/stellenwelt_v2`, and nothing else. Claim with the `in progress` label, close by merging a PR whose body says `Closes #<n>`, and put reasoning in the issue body.
- `docs/owner-list.md` is the single place for every open step only Nicolas can do (setup, console and DNS settings, picks, decisions). Never list his steps in a runbook, issue, PR body or reply as the source: add the step there in the PR that creates the need, link to it from elsewhere, and delete it when done.
- `docs/decisions.md` is the dated decision log; add a line in the same PR that acts on a decision. `docs/roadmap.md` is the ten-line phase plan.
- **Feature freeze** until the beta has 10 real users: build only what the roadmap lists plus High findings from the sweep; new ideas go to the ideas tracker, not a PR. An open High finding blocks new feature work in its area.
- Comments state the invariant and the non-obvious why, in the present tense. History goes in the commit.

## Green means CI

`.github/workflows/ci.yml`, job `check` (env `ADAPTERS=fake`, `DATABASE_URL=postgres://ci:ci@localhost:5432/ci`, `SITE_ORIGIN=http://localhost:5173`), in this order:

1. `npm ci`
2. `npm run typecheck` (`react-router typegen && tsc`)
3. `npx biome ci .`
4. `npx eslint .`
5. `npx drizzle-kit check`
6. `npm run build`
7. `npm audit --omit=dev --audit-level=high`

Job `unit` (three shards in parallel) runs the tests, `npm test -- --run --shard=N/3`; the `check` job has no test step. Locally run the whole suite with `npm test -- --run`, after biome and eslint (the `verify` skill does).

Job `secrets`: gitleaks over the full history (pinned by SHA).

Job `e2e`: Postgres 16 service, `npx playwright install --with-deps chromium`, `npm run test:e2e -- --trace off`.

Workflow `Visual` (`.github/workflows/visual.yml`) runs on pull requests that touch `app/**` or the Storybook setup and fails when a story drifts from `visual/baselines/`. Baselines are rendered on the CI runner only; refresh them after an intended UI change as `README.md`, "Storybook and visual checks", describes.

Run the `verify` skill before pushing. It runs these in CI's order and stops at the first failure. Run `npm run format` before committing (Biome, width 100).

## Hard rules

Work on a branch and open a PR. Never commit to `main`.

- No feature work in an area with an open High finding. A `work-todos` run batches one area into one pull request a day; a task thread opens its own.
- Auto-merge is off. A thread merges its own PR when CI is green (decision 2026-12-01, `docs/decisions.md`).
- **No production writes or deploys by Claude.** The beta deploy is the owner's, per `docs/beta-deploy.md` (skill `deploy-beta` only prepares it). Staging is the one exception: Claude may redeploy it, migrations included, only by running the "Deploy staging" workflow from `main` (`docs/staging.md`), never with `gcloud` or `firebase` directly. Anywhere else, run migrations against a Neon dev branch only.
- Stripe keys are secrets, never `VITE_*` (Vite inlines those into the bundle). **Payments are off** until the owner decides: do not set `BILLING_MODE=live` anywhere, and do not widen what `paidPublishingEnabled()` turns on.
- **Exercise the real configuration, not only fakes.** A thread that touches an adapter, `env.ts` or a dependency adds a test that builds `container.ts` with `ADAPTERS=real` and dummy env (`app/.server/adapters/container.real.test.ts`). `npm run dev` runs `scripts/check-setup.mjs` (stale `node_modules`, missing optional keys); `tools/imports-declared.test.ts` fails on an undeclared import.
- **External services go through `app/.server/adapters`.** Only `container.ts` chooses real or fake. Everything else imports `adapters`. Tests and e2e run with `ADAPTERS=fake`. Adapters never import from `features/`. Detail: `app/.server/adapters/README.md`.
- Public listing visibility has one definition, `publiclyVisible()` in `app/features/listings/browse/visibility.server.ts`. Use it wherever listings are shown, counted or listed to the public.
- An unverified user is treated as signed out (`readViewer` in `app/.server/auth.ts`).
- **Owner is Nicolas.** Mac with zsh day to day, Windows for some ops. Any command carrying an environment variable also needs a PowerShell form (`$env:VAR = "value"` on its own line).
- **Verify any UI change in the real app** (`npm run test:e2e`, signed in via `e2e/helpers/auth.ts` where needed), not on a test page, cover it with a layout assertion in `e2e/layout.spec.ts`, and add the page to `e2e/visual-audit.spec.ts`, which finds clipped, misaligned, overlapping and too-small things on its own.
- Change a database read or write path only with a test that runs it on PGlite (`createTestDb`).
- Do not add a dependency without saying why in the PR body.

## Subagent models

A subagent that names no model inherits the parent's, so name one on every `Agent` call.

| Model    | Use for                                                                   |
| -------- | ------------------------------------------------------------------------- |
| `haiku`  | Read-only lookups that return a fact.                                     |
| `sonnet` | Anything that writes code, plans, or reviews a diff.                      |
| `opus`   | Only where judgment is the work: open design, security review, the sweep. |

Project agents in `.claude/agents/`: `checker` (haiku, read-only facts), `implementer` (sonnet, writes code test first), `reviewer` (sonnet, reviews a diff), `planner` (opus, plans L/XL work), `role-reviewer` (sonnet, walks the site as one role). Never put code-writing or review on `haiku`.

## Testing

**Write the test first, run it, and watch it fail for the reason you predicted.** A test that fails on a bad import or a typo'd matcher is broken, not red. If the first run passes, it asserts something already true.

- Exemptions: a pure refactor, layout and styling, dependency bumps, throwaway spikes.
- Every bug fix starts with a test that reproduces it.
- Vitest runs only `app/**/*.test.ts` and `tools/**/*.test.ts`. Hook tests under `.claude/` use `node --test`.
- The `red-green` skill has the procedure.

## Commits

Conventional-commit prefix, then a plain subject saying what changed, lowercase, no trailing period, 72 characters or fewer: `feat(listings): state the minimum pay`. The why goes in the body.

## Skills

| Skill                                | Use it when                                                                                                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `verify`                             | Before pushing: the CI gate locally, in CI's order.                                                                                                                |
| `red-green`                          | Starting any feature or bug fix.                                                                                                                                   |
| `db-migrate`                         | Any schema change: generate, review the SQL, apply to a Neon dev branch.                                                                                           |
| `todo`                               | Capturing an issue without touching the working tree.                                                                                                              |
| `triage-todos`                       | Verifying and labelling `needs-triage` issues.                                                                                                                     |
| `work-todos`                         | Working the issue list, unattended or with the owner reachable.                                                                                                    |
| `staging-check`                      | Seeing a change work in a real browser, locally or on beta. Never production.                                                                                      |
| `role-walk`                          | A usability review from one role's point of view; writes a findings report.                                                                                        |
| `deploy-beta`                        | Preparing a beta deploy for the owner to run. Claude does not deploy.                                                                                              |
| `modern-web-guidance`                | Before writing HTML, CSS or client-side JS.                                                                                                                        |
| `frontend-design`                    | Shaping or critiquing UI. Read `DESIGN.md` first: it is the brief, and it and the tokens win.                                                                      |
| `react-router`                       | Route modules, loaders, actions, framework-mode questions.                                                                                                         |
| `diagnosing-bugs`                    | A bug of unknown cause: build a failing loop first, then hand to `red-green`.                                                                                      |
| `web-design-guidelines`              | Reviewing UI files for accessibility and interface rules.                                                                                                          |
| `vercel-react-best-practices`        | React performance rules. Read only the rules that apply; skip Next.js and `server-*` ones.                                                                         |
| `sweep`                              | Recurring security, dead-code and simplification sweep by parallel subagents; reports one doc. Modes: full, audit (ranked doc only), cleanup (dead-code PRs only). |
| `security-audit`                     | Vendored from Cloudflare (pinned, see its `UPSTREAM.md`): the method of the sweep's security lane; guidance mode by default.                                       |
| `thermo-nuclear-code-quality-review` | Read, never invoked: the `work-todos` sweep applies it.                                                                                                            |

## Workflow and review

- **One fresh thread per task.** It plans, builds and merges its own PR; no standing role threads (architect, design, reviewer). Only staging/ops and the scheduled sweep stay standing, because they hold live state. A new thread rereads the docs, so the docs are the memory.
- **Docs stay current in the same PR:** `ARCHITECTURE.md`, `DESIGN.md`, `docs/owner-list.md`, `docs/decisions.md` and the `.claude/rules` files, whichever the diff makes stale.
- **Review scales with risk**, decided by the area, not the size:
  - Small or mechanical changes (one-line fixes with a test, copy, styling, dependency bumps): no `/simplify`, no reviewer; CI and the lint gates are enough.
  - Normal features: run `/simplify` once before the PR, then `/code-review` at medium effort.
  - Migrations, auth, payments, uploads, anything touching personal data, whatever the size: `/simplify`, `/code-review` at high effort, a fresh Opus review that sees only the diff and the spec, and `/security-review`.
- Before opening any PR, read your own diff and remove what an approach you tried and dropped left behind (dead code, unused files, styles, tests, config); `/simplify` can do it.
- Before opening any PR, re-read the `.claude/rules` files that match the diff (`security.md` and `errors.md` for most route and server changes). A rule you break on purpose gets a comment saying why.

## Path rules

`.claude/rules/*.md` (`architecture`, `db`, `auth`, `billing`, `ui`, `i18n`, `testing`, `adapters`, `security`, `errors`) load when you touch their paths. They hold the traps for that area.

## Compact instructions

When compacting, keep: the current issue and branch, the PR number and its CI state, open review threads, what is waiting on the owner, and decisions made in this session with their reason. Drop test and build output, file contents already committed, and searches that led nowhere.
