---

name: verify
description: Run CI's check job locally in CI's exact order and stop at the first failure; use when the user says "verify", "preflight", "run the checks", "is this green?", "ready to merge?", or before pushing or merging a branch.
---

# Verify

Reproduce CI locally. The authority is `.github/workflows/ci.yml`; if it and this
file disagree, the workflow wins and this file is stale. Fix it.

**Stop at the first failure.** Report it and run nothing after it. Later steps are slow,
and a typecheck failure makes the test result meaningless.

**Dispatch this to the `checker` agent** (model `haiku`) so the build and test output stays
out of the main context. Tell it to return at most 15 lines: the failing step, the last
30 lines of that step's log, and nothing else on success except "all green".

## 0. Look at the diff first (five seconds)

```bash
git diff --name-only main...HEAD
```

If the diff adds implementation and no test beside it, say so now. CLAUDE.md wants the
test first. A migration file in `drizzle/` with no change under `app/.server/db/schema/`
(or the reverse) is also worth a sentence.

## 1. The check job, in order

CI sets these three variables for the whole job. Set them the same way.

```bash
export ADAPTERS=fake DATABASE_URL=postgres://ci:ci@localhost:5432/ci SITE_ORIGIN=http://localhost:5173
```

PowerShell:

```powershell
$env:ADAPTERS = "fake"
$env:DATABASE_URL = "postgres://ci:ci@localhost:5432/ci"
$env:SITE_ORIGIN = "http://localhost:5173"
```

Then, one at a time, each redirected to a log file:

```bash
npm ci
npm run typecheck
npx biome ci .
npx eslint .
npm test -- --run
npx drizzle-kit check
npm run build
npm audit --omit=dev --audit-level=high
```

- `npm ci` is unconditional. A `node_modules` at the wrong version passes locally and fails
  in CI, which always installs from the lockfile.
- `npm test` is `vitest`, which watches by default. Always pass `--run`.
- `npx biome ci .` fails on formatting. `npm run format` fixes it. Commit the result.
- `drizzle-kit check` fails when migration snapshots disagree. See the `db-migrate` skill.
- `npm audit` fails on a high or critical advisory in a production dependency. Bump or replace
  the package; say in the PR body why if you cannot. CI also runs a `secrets` job (gitleaks over
  the full history) that has no local step.
- ESLint also enforces `process.env` only through `app/.server/env.ts` and no server-only
  imports from client code (`eslint.config.js`).
- The database URL above points at nothing. Unit and PGlite tests do not use it.

## 2. The e2e job, only if a Postgres is reachable

CI's `e2e` job runs against a Postgres 16 service. Locally you can run it only if one
answers on the URL below. Tell by trying:

```bash
pg_isready -h localhost -p 5432
```

Exit 0 means a server is there. Use a disposable database, never one with data you
care about: the suite migrates and seeds it. If `pg_isready` is missing or exits
non-zero, do not run e2e. Say "e2e runs in CI" and stop there.

```bash
export E2E_DATABASE_URL=postgres://postgres:postgres@localhost:5432/stellenwelt_e2e
npx playwright install --with-deps chromium
npm run test:e2e -- --trace off
```

PowerShell:

```powershell
$env:E2E_DATABASE_URL = "postgres://postgres:postgres@localhost:5432/stellenwelt_e2e"
npx playwright install --with-deps chromium
npm run test:e2e -- --trace off
```

`--trace off` matters: traces are large and nobody reads them here. On Linux without root,
`--with-deps` may fail; drop it if the system libraries are already installed.

## 3. Report

One line per step: passed, failed, or skipped (with why). On failure, the step, the
first error, and the file it points at. Say plainly whether e2e ran or was left to CI.
Do not claim "green" for a run that skipped e2e; say "green except e2e, which CI runs".
