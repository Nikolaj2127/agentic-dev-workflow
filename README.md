# Agentic development workflow

The Claude Code setup behind **StellenWelt**, a job platform for Austria and Germany that I build with AI coding agents. The product code is private; this repo holds the part that makes the agents work reliably: the agent roles, the skills they follow, the hooks that guard them and the CI gates every change must pass.

The product it drives has about 60,000 lines of TypeScript (React Router, PostgreSQL with Drizzle, Firebase Auth, Stripe), 350+ test files and 21 Playwright end-to-end specs.

## The idea

An agent's claim that something works is a lead, not a fact. So the workflow splits the work across agents that check each other, forces tests to come first, and lets nothing reach `main` that CI has not verified.

```mermaid
flowchart LR
    I[GitHub issue] --> C{Controller<br/>work-todos skill}
    C -->|S / M items| P[planner<br/>opus or sonnet]
    C -->|XS items| IM
    P -->|plan file| IM[implementer<br/>sonnet, own worktree]
    IM -->|diff| R[reviewer<br/>sonnet]
    R -->|SPEC or QUALITY fail,<br/>up to 3 rounds| IM
    R -->|pass| K[checker<br/>haiku: runs CI locally]
    K --> PR[Pull request]
    PR --> CI[CI gates]
    CI -->|green| M[main]
```

## Agents (`.claude/agents/`)

| Agent | Model | Job | Cannot |
| --- | --- | --- | --- |
| `planner` | opus (large items), sonnet | Checks the issue against the code as it is now, decides whether an agent can build it, writes a plan with "Done means" lines and the failing test to write first | Edit any existing file |
| `implementer` | sonnet | Builds one planned change test-first in an isolated git worktree | Push, open or merge a PR, widen the scope |
| `reviewer` | sonnet (opus for auth, payments, migrations) | Grades the diff against the plan: a spec verdict, a quality verdict, findings ranked Blocker / Should fix / Nit | Fix anything |
| `checker` | haiku | Runs a named check or answers one factual question, in under 20 lines | Edit files or change state |
| `role-reviewer` | sonnet | Plays one kind of user (visitor, job seeker, recruiter) in a real browser and reports what got in the way | Touch production |

The cheap model never writes or reviews code: it misses traps. Each dispatch ends with a cap on how long the answer may be, so the controller's context lasts a whole run.

## Skills (`.claude/skills/`)

- `work-todos`: the controller loop. Picks issues by priority, sizes them into lanes, dispatches planner, implementer and reviewer, keeps a ledger so a run survives context compaction, and checks that the first commit of every item touches only tests.
- `red-green`: write the failing test first and watch it fail for the predicted reason. A test that fails on a typo is broken, not red; a test that passes on the first run asserts nothing new.
- `verify`: runs CI's exact steps locally, in CI's order, and stops at the first failure.
- `sweep`: a recurring audit by three parallel subagents (security, dead code, simplification). The main thread re-runs every finding's evidence before reporting it, and has high-severity security findings challenged by a second agent.
- `todo`, `triage-todos`: capture work as GitHub issues and verify each one against the code before it is labelled.
- `role-walk`, `staging-check`: browser-based usability and smoke checks on staging, never production.
- `db-migrate`: schema changes through generated, reviewed migrations only.

## Hooks (`.claude/hooks/`)

Each hook is split into a pure `*.core.mjs`, tested with `node --test`, and a thin wrapper.

- `guard`: blocks migration commands unless `DATABASE_URL` points at localhost and does not mention production.
- `config-protect`: blocks edits to lint, format and TypeScript configs, so an agent fixes the code instead of loosening the rules.
- `quiet-gate`: wraps test and lint commands. A failure comes back in full; a long success shrinks to its summary lines and a log path, which saves context.
- `format`: formats every edited file with Biome.

## CI (`ci/`)

The product's GitHub Actions workflows, Dependabot config and pull-request template, kept in `ci/` so they do not run here (this repo has no app to build).

Every pull request must pass type checks, Biome, ESLint, migration consistency, the build, a dependency audit, the unit tests in three shards, the end-to-end tests on Postgres 16, a gitleaks scan of the full history and, for UI changes, visual regression against Storybook baselines.

## What is not here

- The application code, and the `docs/`, `app/` and `e2e/` files the instructions refer to.
- Third-party skills the setup also uses (Cloudflare's security audit, Vercel's React guidelines, React Router and web-design guidance), which carry their own licenses.
- Deployment workflows and environment details.
