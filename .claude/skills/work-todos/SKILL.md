---

name: work-todos
description: Work through the open GitHub issues in Nikolaj2127/stellenwelt_v2 as a controller that dispatches planner, implementer and reviewer agents; use when the user says "work the list", "work the todos", "get as much done as you can", or names an issue to build.
disable-model-invocation: true
---

# Working the issue list

You are a **controller**: you pick items, dispatch the work, read the verdicts, land the pull
request, and move on. You do not read diffs or write code. Two failures end a run, and most
rules exist for one of them: your context runs out (so pass paths, not contents, and keep one
item's state in the ledger), or the run feeds itself (findings become issues become items,
which the priority sort and the filing bar break). Each subagent loads CLAUDE.md, so cost is
the number of dispatches; the size label picks the lane.

## The list

```bash
gh issue list --repo Nikolaj2127/stellenwelt_v2 --state open --label dev --limit 100 \
  --json number,title,labels --search '-label:"in progress" -label:owner -label:needs-triage'
```

Take items most important first (`priority: 0` before 5), cheapest within a priority; never
cheapest-first overall. Unattended, nothing above `M` is built, at most three `priority: 4`
items. Anything that needs payments enabled is `owner`. `owner` items come last, as questions.

**High findings block their area (plan P2).** Before picking a feature item, list the open
`bug` issues that carry a High finding (the repo has no `High` label yet; the issue title or body
says "High"): `gh issue list --repo Nikolaj2127/stellenwelt_v2 --state open --label bug --search 'High in:title,body'`.
Skip every feature item in an area with one open, and work the finding first, unless Nicolas has
accepted it in writing on the issue. Fixes are never blocked.

**One PR per area per day (plan P4).** Batch items of one area into one branch and one PR a day
rather than a PR per small change. Fixes for a High finding and work Nicolas asked for by name
are exempt and land alone. This rule is for todo runs only: a thread
working one task opens its own PR.

Cloud sessions: `gh issue edit`, `gh pr create`, `gh pr merge` can 403; use the GitHub MCP tools.

## Lanes

| Size           | Lane      | Dispatches                                                                                                                                                                                                             |
| -------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `XS`           | quick     | `implementer` alone (premise check, mini-plan, test first, fix, PR body). Add a `reviewer` only if the diff touches `drizzle/`, `app/.server/db/schema/`, auth, billing, the Dockerfile, `firebase.json` or `.github/` |
| `S`, `M`, none | standard  | `planner`, then `implementer`, then `reviewer`, up to three fix rounds                                                                                                                                                 |
| `L`, `XL`      | plan only | `planner` only; the plan goes in the issue, nothing is built                                                                                                                                                           |

An implementer that finds the item is not quick returns `ESCALATE`. A planner may return
`PLAN_ONLY` for an `S` or `M`; its call stands. Up to three `XS` items of one kind may share
a branch and PR (one `Closes #N` each). Priority 0 and 1 land alone.

## Models

Agents in `.claude/agents/`: `planner`, `implementer`, `reviewer` (`sonnet`), `checker` (`haiku`). Name a model on every call. `opus` only for the planner on `L`/`XL` and the
reviewer on a diff touching auth, billing or a migration. Never `haiku` for the three:
it misses traps. End each dispatch prompt with a cap ("return at most 10 lines; the rest
goes to `<path>`").

## Setup, once

1. `git fetch origin && git switch main && git pull`, then dispatch the `checker` agent with
   the `verify` skill. A red `main` is item zero, or write it up and stop.
2. The ledger is `/mnt/project-files/work-todos/ledger-v2.md` (outside a project, the scratchpad;
   say so). New, or last line `run: ended`: append a `# run started <date>` header. Changed in
   the last two hours and not ended: another run is live; stop. Otherwise resume: `landed`
   is done; a last line `started` was interrupted, so check `git log` and open PRs first.
3. Scratch files go in `.worktodos/item-<n>/` (git-ignored). The ledger is the record.

**The ledger is your memory.** After compaction it and `git log --oneline main` are the
truth. Append a line before every dispatch and after every landing (`item 71: landed, PR #20`).

## Per item

### 0. Check, claim, branch

The list may be hours old. Skip the item (ledger `skipped, taken`) if it now carries
`in progress`, is closed, a remote branch names it (`git ls-remote --heads origin | grep -E
"[/-]71(-|$)"`), or an open PR mentions it. Then claim it and branch; the branch name
carries the issue number because that is what the check finds. Record `BASE` first.

```bash
gh issue edit 71 --repo Nikolaj2127/stellenwelt_v2 --add-label "in progress"
gh issue view 71 --repo Nikolaj2127/stellenwelt_v2 --json title,body --jq '.title + "\n\n" + .body' > .worktodos/item-71/brief.md
git switch -c fix/71-<slug> main && BASE=$(git rev-parse HEAD)
```

### 1. Plan and implement

Quick lane: dispatch `implementer` with the brief, plan and report paths. Standard lane:
dispatch `planner` with the brief and plan paths. It returns at most eight lines: `DEV`,
`OWNER` (the specific question) or `PLAN_ONLY`. Then dispatch `implementer` with the plan,
report and PR-body paths. The plan is the reviewer's spec, so this lane never skips it.

### 2. Red-green check

```bash
git show --pretty="" --name-only "$(git log --format=%H --reverse $BASE..HEAD | head -1)"
```

The first commit should touch only test files. A source file with no exemption named (pure
refactor, styling, dependency bump, spike) means the test came late: send it back as a fix
round. This is the only test-first enforcement; never drop it.

### 3. Review

Write the diff to a file, never through your context:

```bash
{ git log --oneline $BASE..HEAD; git diff --stat $BASE..HEAD; git diff -U10 $BASE..HEAD; } > .worktodos/item-71/review.diff
```

Dispatch `reviewer` with the plan, report and diff paths. It returns a spec verdict, a quality
verdict, findings graded Critical, Important or Minor, and an out-of-scope line.

The `reviewer` agent is this run's spec check against the plan. CLAUDE.md, "Workflow and
review", still applies on top: on a standard-lane item run `/simplify` once and `/code-review`
at medium effort before the PR; on a diff touching a migration, auth, payments, uploads or
personal data use `/code-review` at high effort, the Opus review and `/security-review`. The
quick lane skips both unless it touches one of those areas.

- `SPEC: FAIL` on an unmet "Done means": another round, or rule that the item narrows.
- Minor findings are ledgered, never fixed in the loop.
- At most three fix rounds: resume the same implementer with the open findings verbatim.
- Never fix a finding yourself: nobody would review it.

### 4. Verify and file findings

Dispatch the `checker` agent with the `verify` skill (e2e runs in CI). On failure send the
implementer the log path and its last 30 lines. Anything out of scope becomes an issue or
nothing, never part of this diff: file it (`todo` skill) only if the finder named what goes
wrong, at most two per item and six per run. Never file this item's own remainder.

### 5. Land it and keep going

The implementer wrote `.worktodos/item-71/pr-body.md`, ending `Closes #71` (or `Part of #71`).

```bash
gh pr create --repo Nikolaj2127/stellenwelt_v2 --title "..." --body-file .worktodos/item-71/pr-body.md
gh pr merge <n> --auto --merge
```

Do not wait for CI; `main`'s ruleset lands nothing red. Ledger `PR #n open`, then
`git switch main && git pull`. Before each new item check this run's open PRs: red CI gets its
fix round first, a conflict means the implementer merges `main` in. At most three of this
run's PRs open at once; an item whose files overlap an open PR waits. A migration in
`drizzle/` is a step for the owner: say so in the body (`db-migrate`).

## Endings

None is "stop and wait for the owner". Ledger each and take the next item.

- **Landed:** `Closes #N` closed it; remove `in progress`.
- **Narrowed or planned only:** part landed under `Part of #N`, or no PR; rewrite the issue's
  `## Context` to what is left or the plan's lasting reasoning.
- **Owner:** add `owner`, remove `in progress`; under `### What this needs from the owner`
  write the specific question ("30 or 60 days?", not "needs a decision").
- **Abandoned:** three fix rounds miss the plan, or the plan rested on something untrue.
  Delete the branch, add what was tried to `## Context`, remove `in progress`.

## Rulings, not stalls

Decide, ledger `Ruling: <what>, <why>, <cost if wrong>`, keep going. Only these stop an
unattended run: a destructive operation, spending money, a deploy or production database
change (never Claude's), or a `main` red for reasons no item explains.

## End of run

Invoke `triage-todos` over the issues this run filed (once). A priority 0 to 2 result is
worked this run; 3 and 4 wait. Then write the summary from the ledger (PR numbers, what failed, issues filed, branches to
delete) so it reads without `.worktodos/`. End the ledger with
`run: ended`. **Owner items come last:** list their questions for Nicolas.
