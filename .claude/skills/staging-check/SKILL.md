---

name: staging-check
description: Drive a real browser through the staging/beta site (also signed in as a QA seeker or recruiter) or a local dev server to see a change working; use when an issue ends in an owner check ("check in the browser", "verify on beta", "click through it") or the user asks to see a change in a browser.
disable-model-invocation: true
---

# Staging check

A browser check replaces the step an issue leaves to the owner: open the site, do the
thing, look at the page and the console. Run it against the beta site or a local dev
server. **Never against production.**

## Rules

- **Staging, beta or localhost only.** A signed-in click on a real site applies, messages or
  deletes for real. Staging is `<staging-url>`. If the origin is not
  that, the beta Hosting URL or `http://localhost:<port>`, do not navigate.
- **No password on a command line or in a transcript.** Read credentials from the
  environment. If a value is not set, ask the owner once, and never ask for a password in chat.
- **Stripe is in test mode on beta.** Pay only with test card `4242 4242 4242 4242`, any
  future date, any CVC.
- **Leave the site as you found it.** Name anything you create `QA ...` and delete it.
- **Confirm a bug in a fresh browser context before reporting it.** A long-lived session
  goes stale in ways a visitor never sees.
- An `owner` issue stays the owner's to close. Report what passed, with evidence.

## Where to look things up

- The beta URL (`https://<site-id>.web.app`), the Firebase project and the runtime
  settings are in `docs/beta-deploy.md`. The site id is chosen by the owner and is not in
  the repo. If you do not have it, say the owner supplies it.
- Beta sign-in is limited to `BETA_EMAIL_ALLOWLIST`. The QA accounts are listed in
  `tools/ops/staging-login.ts`; their password is the environment variable
  `STAGING_TEST_PASSWORD` and is never in the repo. Do not invent addresses.
- `e2e/*.spec.ts` shows which routes exist and how to assert on them (roles, URLs, status
  codes). `scripts/seed.ts` shows what a seeded database holds (for example the listing
  `/job-listing/beispielstelle`).
- A sandbox may block the beta hosts at the network proxy. Test with
  `curl -sI https://<site-id>.web.app | head -1`. A proxy 403 means the host is not
  allowed: tell the owner, and fall back to local.

## Local run (no accounts needed for public pages)

Needs a Postgres you can write to. Use a disposable one.

```bash
export ADAPTERS=fake DATABASE_URL=postgres://postgres:postgres@localhost:5432/stellenwelt_dev SITE_ORIGIN=http://localhost:5173 ALLOW_DEMO_SEED=1
npm run db:migrate && npm run db:seed
npm run dev
```

PowerShell:

```powershell
$env:ADAPTERS = "fake"
$env:DATABASE_URL = "postgres://postgres:postgres@localhost:5432/stellenwelt_dev"
$env:SITE_ORIGIN = "http://localhost:5173"
$env:ALLOW_DEMO_SEED = "1"
npm run db:migrate
npm run db:seed
npm run dev
```

`ADAPTERS=fake` swaps the real mail, Stripe and storage adapters for fakes, so nothing
leaves the machine. The seed refuses to run without `ALLOW_DEMO_SEED=1`. Check the
database host before `db:migrate`. If a pooled production URL is in your environment,
stop.

## Signed in on staging (QA accounts)

`scripts/staging-login.ts` signs in through the real `/signin` form (no API key, no direct database
write, no admin credentials; signing in and accepting terms are recorded as for a person), accepts the terms page if it shows, and saves the browser
session to a file:

```bash
npx tsx scripts/staging-login.ts --role seeker --out-dir "$TMPDIR/qa"
```

Roles: `seeker`, `seeker2`, `recruiter`, `member`. The password is read from
`STAGING_TEST_PASSWORD` (never pass it as an argument). Then load the session in your script:

```js
const context = await browser.newContext({ storageState: "<out-dir>/seeker.state.json" });
```

- **The state file is a live session cookie** (valid for days). Keep it in the scratchpad or
  `$TMPDIR`, never in the repo, never commit or attach it, and delete it when you are done.
- **No admin.** The admin area needs a real second factor, so unattended checks cannot open it.
- A first-time recruiter has no company: create one named `QA ...` in the UI, then delete it
  when done.
- The sandbox blocks hosts by default. Test with `curl -sI <staging-url> | head -1`;
  a proxy 403 means the host is not allowed yet. Say so and fall back to local.
- A session lasts as long as the cookie; sign in again rather than reusing an old file.
- Locally the same script works against the Auth emulator and an `ADAPTERS=fake` server
  (`--base-url http://localhost:4173`, account email verified).
- Set `PLAYWRIGHT_CHROMIUM_EXECUTABLE=/opt/pw-browsers/chromium` if Playwright cannot find its browser.

## Driving the browser

Write a short script in the scratchpad, not the repo, and run it with Node. Use
`chromium.launch()` from `playwright` (installed by `npx playwright install chromium`):

```js
import { chromium } from "playwright";
const browser = await chromium.launch();
const page = await (await browser.newContext({ locale: "de-DE" })).newPage();
page.on("console", (m) => m.type() === "error" && console.log("console:", m.text()));
page.on("pageerror", (e) => console.log("pageerror:", e.message));
await page.goto(process.env.BASE_URL);
await page.screenshot({ path: "home.png", fullPage: true });
await browser.close();
```

- Set `BASE_URL` to the beta URL or `http://localhost:5173`.
- Prefer role and label locators. The site is German by default; check the English side by
  setting the `lang` cookie, as `e2e/smoke.spec.ts` does.
- Read the screenshot file to see it. Use screenshots for layout questions and evidence.
- Test a write, not only a page load: a page can render while sign-in or checkout fails.

## Report

Say what you did, in order, and what you saw: the page, console errors, the screenshot
where it helps. Name the target (beta or local) and the role. For an issue whose last
step was the check, the report is the owner's evidence to close it. Anything the check
turned up that the issue did not ask about goes to the `todo` skill.
