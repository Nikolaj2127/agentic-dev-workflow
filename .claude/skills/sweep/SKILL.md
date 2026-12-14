---

name: sweep
description: Recurring full sweep of this repo by parallel subagents, one lane each for security, dead code and simplification; the thread verifies every finding, reports one ranked doc, and applies only proven dead-code removals. Use for the scheduled weekly sweep, or when the user says "run the sweep", "audit and clean up v2" or "find what can be simplified".
---

# Sweep

One run covers three lanes in parallel. The thread plans, verifies and reports; the subagents search.
It has three modes (default: full).

- **Full:** all three lanes, as below.
- **Audit:** the security lane alone, plus a research step. Read-only: research current guidance for
  the rotating area (OWASP, framework docs, `modern-web-guidance`; record each source URL and date
  read), audit against it, and publish the ranked doc. Build nothing, cap at 15 findings.
  Triggers: "run the audit", "audit v2".
- **Cleanup:** the dead-code lane alone, then removals only. Triggers: "clean up v2", "remove dead code".
  A pure removal needs the existing suite to pass untouched; never touch applied `drizzle/` migrations.

Every finding carries a prevention (rule line, lint rule, CI gate or test); one without is incomplete.

**Ledger first.** Read `/mnt/project-files/v2-maintenance/ledger.md`. Anything `reported`,
`declined`, `kept` or `later` is skipped unless the code or the guidance behind it changed.
Pass the skip list to every lane.

## Steps

1. **Scope.** `git log --since=<last run date from ledger> --oneline` and `git diff --stat`. Changed
   areas get a full pass; unchanged areas get a spot check, except one rotating area per run
   (auth, db, adapters, routes/ui, tests/CI, deps; the ledger says which is next).
2. **Cheap read-only facts first** (a `checker` on `haiku`): `npm audit --omit=dev`, `npx knip`,
   `npm run typecheck`, `npm run lint`. Hand the output to the lanes so they do not re-run it.
3. **Spawn the three lanes in one message**, each with the scope, skip list, fact output and the
   rules to apply. Name the model on every call; never `fable`.

   | Lane           | Model    | Looks for                                                                                                                                                                                                                                                                                                                               | Rules to apply                                      |
   | -------------- | -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
   | Security       | `opus`   | Missing authorisation on loaders, actions and `/api` routes; IDOR; unvalidated input; unsafe HTML or redirects; secrets in code, logs or URLs; session, CSRF, headers, rate limits; webhook verification; dependency advisories; anything breaking `.claude/rules/security.md`, `auth.md`, `billing.md`. Cite OWASP with the date read. | `security.md`, `auth.md`, `billing.md`, `errors.md` |
   | Dead code      | `sonnet` | Unused files, exports, dependencies, routes, i18n keys, env vars, stale docs, unreferenced adapters. Sort each as dead, seam or unclear (seam: an adapter interface, fake, flag or extension point for an optional extra; see `app/.server/adapters/README.md`).                                                                        | `adapters.md`, `architecture.md`                    |
   | Simplification | `sonnet` | Duplicated helpers, logic that belongs in `shared/`, needless abstraction, over-long modules, client work that the server or platform already does, patterns the `react-router`, `vercel-react-best-practices` and `modern-web-guidance` skills mark as better. Apply `thermo-nuclear-code-quality-review` as the checklist.            | `architecture.md`, `ui.md`, `db.md`                 |

   **Security method.** The security lane follows the vendored Cloudflare `security-audit` skill
   (`.claude/skills/security-audit/`, pinned in its `UPSTREAM.md`); it is the method, not a second
   audit. Run it in its **guidance mode**, never the full six-phase audit (no output directory, ledger
   JSON or validators) unless the owner asks for a full audit. The agent reads `SKILL.md` and, only
   as they apply to v2, `ATTACK-CLASSES.md`, `WEB-PROTOCOL-AND-AUTH.md`, `CLIENT-SIDE.md`,
   `DATA-ISOLATION-AND-LIFECYCLE.md`, `SUPPLY-CHAIN-AND-RELEASE.md` and
   `RESOURCE-EXHAUSTION-AND-AVAILABILITY.md`; the cloud, AI, memory-safety, desktop and mobile
   files do not fit this stack. It works from a concrete invariant (lower-trust principal, input,
   control, crossed boundary, affected resource, observable result), marks a finding `confirmed` only
   with that trace, uses `needs_validation` (no severity) when the deciding fact is outside the repo,
   and uses the skill's severity anchors. It never runs target code or touches deployed services.
   The sweep's own finding format, thread verification and refutation step below still apply.

   Each lane returns findings as: id, title, `file:line`, evidence (the command or grep that shows
   it), why it matters, fix sketch, size (XS to L), and a **prevention** (rule line, lint rule,
   CI gate or test). Lane agents are read-only. They ask the thread for advice when unsure and
   never guess; they never write secret values, only file and line.
4. **Verify, in the thread.** A subagent's claim is a lead, not a fact. For every finding:
   open the cited lines, re-run its evidence, and check `CLAUDE.md`, `.claude/rules/` and
   `ARCHITECTURE.md` for a documented decision. Drop what does not hold. Mark a finding
   `confirmed` only when you saw the evidence yourself. For each security finding rated high
   or above, have a second `opus` or `sonnet` agent try to refute it. Merge duplicates across lanes.
5. **Act.**
   - **Security and simplification: propose only.** Nothing is fixed or filed without the owner's pick.
   - **Dead code: apply only items proven dead** (no importer, route, test or documented purpose,
     and `knip` plus grep agree) and not a seam. PRs are small, one theme (branch `claude/cleanup-<theme>`), at most
     three, body says what was removed and how it was shown unused, an `implementer` on `sonnet`, `verify` before pushing, merge once CI is green.
   - **Never delete** seams for optional extras, applied migrations, a table or column
     (owner decision), anything under `legal` text, or anything marked unclear. Unclear items go
     in the report as a keep / remove / later choice.
   - Anything needing the owner or a lawyer goes in the report's last section, not in the code.
6. **Report.** One Claude Doc titled `v2 sweep <date>`: a short verdict first; then findings ranked
   (security > data loss > correctness > a11y > perf > simplification > style), capped at 20,
   each with id `S<yyyymmdd>-<n>`, lane, verification status, size and prevention; then what was
   removed (PR links); then the owner section; then a "picks" line answered by id. Post the link
   in the thread, under 80 words. Where a finding names a new class of slip, say which rule or
   gate prevents it next time; if none is practical, say why.
7. **Update the ledger** (append): date, area rotated, doc link, finding ids with status
   `reported`, PRs with what was removed, items marked `kept` or `declined`. When the owner
   answers, set `build`, `declined` or `later`.

## Scheduling

Not scheduled by default. Weekly is enough (the repo changes in bursts). Ask the owner before
creating a schedule; the prompt is "Run the sweep skill on stellenwelt_v2 and report in the
thread." A scheduled run has no one to ask, so unclear items are only reported, never decided.
