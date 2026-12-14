---

paths:

- "app/routes/**"
- "app/features/**"
- "app/.server/**"
- "app/root.tsx"
- "app/entry.server.tsx"
- "app/shared/ui/**"

---

# Errors and logging

Each line is a slip the 2026-11-26 audit found.

- **Unhandled loader and action errors reach the error sink.** `entry.server` exports `handleError`, which calls `errorSink.report`. Do not catch an error only to `console.error` it. Catch it to turn it into a user-facing result, or let it rise.
- **Do not swallow errors.** An empty `catch`, a `catch` that returns a default, or a `.catch(() => {})` hides a failure from the sink. If a failure is allowed, say why in a comment and still report it when it is unexpected.
- **Use the sink adapter, not `console`.** Server code reports through `errorSink` or the small JSON log helper; bare `console.error` bypasses `error_reports` and `/admin/errors`. Never log a secret or personal data (see `security.md`).
- **Expected failures are results, not throws.** A validation error, a conflict or a "not allowed" returns a typed result the form shows. Throw a `Response` with the right status (404, 403) for a missing or forbidden resource; reserve plain `throw new Error` for bugs.
- **Error messages tell the user what to do next.** "Something went wrong" for a withdrawn applicant who cannot re-apply is a bug. Say what happened in the user's language through i18n, not a hard-coded string in a guard.
- **Errors are shown with the `Alert` primitive** (`tone="danger"`), tied to the field where possible. Do not hand-write a `role="alert"` paragraph. A route that can fail on its own data has an `ErrorBoundary` built from `EmptyState` with a way back; 403 and 404 and 5xx read differently.
- **Every mutation form shows pending state and cannot be submitted twice.** Read `useNavigation`, disable the button while it runs, and make the action idempotent when it charges money or sends mail.
- **Long work does not hold resources across I/O.** Do not keep a transaction, a row lock or a pool connection open while you call SMTP, Stripe or storage. Claim in a short transaction, do the I/O outside, then record the result.
- **Pools and clients have error handlers and timeouts.** An unhandled `error` event on a pool crashes the process; a call with no timeout hangs a request. Any new long-lived client sets both.
