---

paths:

- "**/*.test.ts"
- "**/*.test.tsx"
- "e2e/**"
- "playwright.config.ts"
- "vitest.config.ts"

---

# Testing

- **Test first.** Write it, run it, and confirm it fails for the reason you predicted. A failure on a bad import or typo is a broken test, not a red one.
- Run one file: `npm test -- --run app/path/to/file.test.ts`. Add `-t "name"` for one case. Without `--run`, Vitest stays in watch mode.
- Vitest includes only `app/**/*.test.ts` and `tools/**/*.test.ts`, in the `node` environment. A `.test.tsx` file is not picked up by it; do not rely on one.
- The config sets `ADAPTERS=fake` and a dummy `DATABASE_URL`. Never point a unit test at a real database or a real service.
- Database behaviour is tested on PGlite: `const db = await createTestDb()` from `app/.server/db/test-db.ts`, and `db.close()` after. It runs all migrations, so each test gets a clean schema.
- Adapters have contract tests that run against both fake and real (`contract.ts` next to each adapter). Extend the contract, not just the fake.
- Playwright (`e2e/`, `playwright.config.ts`) migrates and seeds a disposable Postgres at `E2E_DATABASE_URL`, builds with `ADAPTERS=fake`, and serves on port 4173. Run `npm run test:e2e -- --trace off`. Install the browser once with `npx playwright install chromium`.
- PowerShell form of the e2e run, on separate lines:
  `$env:E2E_DATABASE_URL = "postgres://postgres:postgres@localhost:5432/stellenwelt_e2e"`
  `npm run test:e2e -- --trace off`
- e2e tests use the seed data from `npm run db:seed` (needs `ALLOW_DEMO_SEED=1`, set by the config). Do not depend on test order; files run in parallel.
- Keep tests free of sleeps. Wait on a visible state or a response.
- Do not weaken or delete a test to get green. Fix the code, or say why the test was wrong.
- `.claude/` hook tests run with `node --test`, not Vitest.
- A feature is not done until `scripts/seed.ts` shows it in a believable state; a screen that looks empty locally is a bug.
