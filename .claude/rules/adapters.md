---

paths:

- "app/.server/adapters/**"

---

# Adapters

- Every outside service sits behind an interface written in StellenWelt words, in `<seam>/index.ts` or `<seam>/contract.ts`. Seams today: `identity`, `mailer`, `errorSink`, `fileStore`, `analytics`, `scheduler`, `notifier`, `payments`, `geocoder`, `github`, and the client seam `map` (`app/shared/map`, chosen as data by `chooseMap`; see the README).
- `container.ts` is the only place that chooses real or fake, from `env.ADAPTERS === "fake"`. Everything else imports `adapters` from it. Never construct a real client elsewhere.
- Each seam has a real implementation (`firebase.ts`, `nodemailer.ts`, `gcs.ts`, `google.ts`, `database.ts`, `none.ts`, `stripe.ts`, `rest.ts`) and a `fake.ts`. The fake exposes what tests need to assert (`sent`, `reports`, `objects`, `events`) and failure switches (`failSendsWith`, `failWritesWith`).
- A contract test (`contract.ts`, run by `fake.test.ts` and the real implementation's test) keeps the fake honest. When behaviour changes, change the contract first, then both implementations.
- Adapters never import from `app/features/`. Dependencies point inward: features use adapters, not the reverse.
- Real adapters read their settings from `app/.server/env.ts`. Add a new variable there and to `.env.example`, and document it in `app/.server/adapters/README.md`.
- Tests, CI and e2e run with `ADAPTERS=fake`. No test may reach SMTP, Firebase, GCS or Cloud Scheduler.
- The fake scheduler accepts the bearer token `fake-scheduler-token`. Real scheduler jobs are verified with an OIDC token whose audience is `SITE_ORIGIN` plus the path.
- Keep the table in `app/.server/adapters/README.md` current when you add or rename a seam.
- A new external service means a new seam: interface, fake, real, contract test, container entry, README row. Stripe is the `payments` seam (see `billing.md`).
