---

name: db-migrate
description: Change the database schema safely with Drizzle; use when the user says "add a column", "new table", "migration", "change the schema", or when you edit anything under app/.server/db/schema/.
---

# Database migrations

The schema is TypeScript in `app/.server/db/schema/`. Migrations are generated SQL in
`drizzle/`. `drizzle-kit` reads `drizzle.config.ts`.

## Never `drizzle-kit push`

`push` changes a database without leaving a migration file. The migration history then no
longer describes any database, and CI's `drizzle-kit check` and the PGlite tests cannot see
the change. Use `generate` and `migrate` only.

## Steps

1. **Write a test first** (see `red-green`) that needs the new column or table. Run it and
   watch it fail for the right reason: the column is missing, not a typo.
2. **Edit the schema** in `app/.server/db/schema/<file>.ts`. New tables are exported from
   `app/.server/db/schema.ts`.
3. **Generate:**

   ```bash
   npm run db:generate
   ```

   Pass `-- --name short_name` for a readable file name.
4. **Read the generated SQL in `drizzle/`.** Do not trust it. Look for:
   - a drop and re-create where you meant a rename (data loss);
   - a `NOT NULL` column with no default on a table that already has rows;
   - a unique index or constraint existing rows may violate;
   - an index built on a large table (needs a plan, not a surprise).
     Edit the SQL by hand if needed. Existing migrations are never edited, only added to.
5. **Check consistency:**

   ```bash
   npx drizzle-kit check
   ```

   This is the same command CI runs.
6. **Run the tests.** `createTestDb()` applies every file in `drizzle/` to PGlite, so a
   broken migration fails here. Add a migration test if the SQL moves data (see
   `app/.server/db/migration-0013.test.ts`).
7. **Commit** the schema change and the generated files (`drizzle/*.sql` and
   `drizzle/meta/`) together.

## Applying

- **Local Postgres or the Neon dev branch only.** `drizzle.config.ts` and `db:migrate` use
  the direct (unpooled) URL, `DATABASE_URL_UNPOOLED`.

  ```bash
  DATABASE_URL_UNPOOLED=postgres://user:pw@localhost:5432/dev npm run db:migrate
  ```

  PowerShell:

  ```powershell
  $env:DATABASE_URL_UNPOOLED = "postgres://user:pw@localhost:5432/dev"
  npm run db:migrate
  ```

  `drizzle.config.ts` falls back to `DATABASE_URL` when the unpooled one is unset, so set
  `DATABASE_URL_UNPOOLED` explicitly every time. Check the host in the URL before you run it. If it is not localhost or the Neon dev
  branch, stop.
- **Beta and production are the owner's step.** `docs/beta-deploy.md` has the beta
  command. Claude does not migrate a shared or production database. Say in the PR body
  that the PR contains a migration and what it does to existing rows, so the owner can
  run it before the deploy.
- Never put a database URL in a file, a commit or a PR. Read it from the environment.
