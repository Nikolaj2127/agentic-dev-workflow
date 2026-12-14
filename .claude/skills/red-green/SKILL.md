---

name: red-green
description: Write the failing test first, then the code that makes it pass; use when starting any feature or bug fix, or when the user says "red-green", "TDD", "test first", or asks how to test something in this repo.
---

# Red, green, then commit

The rule is in CLAUDE.md. This is how to do it here.

## The loop

**1. Say the behaviour in one sentence.** If you cannot, the test will assert whatever the
code happens to do.

**2. Put the test where it belongs.**

| What changed                               | Where the test goes                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------------------- |
| A pure function, loader or action helper   | `app/**/<file>.test.ts` beside the code                                             |
| Anything that reads or writes the database | a test beside the code that calls `createTestDb()` from `app/.server/db/test-db.ts` |
| A migration                                | a test beside `app/.server/db/`, like `migration-0013.test.ts`                      |
| A whole user flow across pages             | `e2e/<flow>.spec.ts` (Playwright)                                                   |

Vitest runs only `app/**/*.test.ts` and `tools/**/*.test.ts`. A test file anywhere else
never runs and never fails. Hook scripts under `.claude/` use `node --test`, not Vitest.

**3. Run it and watch it fail.**

```bash
npm test -- --run app/.server/db/test-db.test.ts
npm test -- --run -t "expired"
```

`npm test` is `vitest`, which watches by default. Always pass `--run` in a non-interactive
shell, or it hangs.

**4. Write the smallest code that passes.** Run the file again.

**5. Run the wider gate before committing.** Use the `verify` skill.

## Database tests

Read `app/.server/db/test-db.ts` first. `createTestDb()` returns a fresh in-memory Postgres
(PGlite, with `btree_gist` and `pg_trgm`) with every migration in `drizzle/` applied. So:

- Create one per test or per file; close it with `db.close()` in `afterAll` or `afterEach`.
- It is real Postgres semantics (constraints, exclusion constraints, transactions), not a
  mock. Prefer it to mocking `db`. A mock agrees with whatever the code does.
- It only knows migrations that exist. After changing the schema, run `npm run db:generate`
  first (see `db-migrate`), or the test database lacks your column.
- PGlite is not Neon. Anything that needs the real server (pooling, extensions beyond
  `btree_gist`, `LISTEN`) is e2e or beta territory.

## End-to-end tests

`e2e/*.spec.ts` run in Chromium against the built app with `ADAPTERS=fake`, on a disposable
Postgres at `E2E_DATABASE_URL`. See `playwright.config.ts`. Run them with `--trace off`:

```bash
npm run test:e2e -- --trace off e2e/smoke.spec.ts
```

Assert on roles, URLs and status codes, never on visible copy, so a translation does not
break them. They need a local Postgres; if none answers, leave them to CI.

## Red, or just broken?

**A test that fails on a bad import, a missing mock, a typo in a matcher, or a missing
column is broken, not red.** It goes green once the typo is fixed whether or not the
feature exists. Read the failure and check it says what you predicted.

**If the first run passes, stop.** The test asserts something already true. Fix the test
before writing any code.

## Bug fixes

The first commit is a test that reproduces the bug and fails. Without a red run there is
nothing to prove the fix fixed anything.

## Exemptions

A pure refactor (existing tests pass untouched), layout and styling, dependency bumps, and
throwaway spikes. Say which one applies and continue.

## Speed

- A test file that never touches the DOM opens with `// @vitest-environment node`.
  If it then fails on a missing global, delete the pragma instead of shimming the global.
- With `userEvent`, use `userEvent.setup({ delay: null })`, and paste instead of typing.
- Mock debounce to a pass-through in component tests; test the delay once, on fake timers.
