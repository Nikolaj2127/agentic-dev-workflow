---

name: role-walk
description: Walk the beta site as one kind of user (visitor, job seeker, recruiter or company member) and write down what that user would trip over, including weak design and ideas a reviewer would raise; use when the user asks for a role walk, a UX review from a user's view, or "go through the site as a recruiter".
disable-model-invocation: true
---

# Role walk

A reviewer subagent plays one kind of user on the beta site, tries to get that user's jobs
done, and writes down where it got stuck, confused or annoyed, plus what a professional UX
reviewer would call weak design or a missed idea. The owner reads the report and picks
what becomes an issue. Browser mechanics and the rules about environments are in the
`staging-check` skill.

## Rules

- **One role per run.** A walk costs real tokens. Walk the role whose screens changed.
- **Beta or a local dev server only**, never production.
- **The report is the output, not GitHub.** Write it to
  `/mnt/project-files/role-reviews/<YYYY-MM-DD>-<role>.md` (outside a project: the
  scratchpad). Nothing is filed until the owner picks it. Picked items go through `todo`.
- **A bug is a finding only once a fresh browser context repeats it.** Opinions (wording,
  layout, a missing feature) need no repeat; mark them as opinions.
- **Leave the site as found.** Anything created is named `QA ...` and deleted afterwards.
- Run the `role-reviewer` agent with `model: "sonnet"`. It reads and judges pages; it does
  not write code.

## 1. Pick the role and the target

| Role                      | Task file                                | Account        |
| ------------------------- | ---------------------------------------- | -------------- |
| Visitor, not signed in    | `${CLAUDE_SKILL_DIR}/roles/visitor.md`   | none           |
| Job seeker                | `${CLAUDE_SKILL_DIR}/roles/seeker.md`    | owner supplies |
| Recruiter (company admin) | `${CLAUDE_SKILL_DIR}/roles/recruiter.md` | owner supplies |
| Company member            | `${CLAUDE_SKILL_DIR}/roles/member.md`    | owner supplies |

Test accounts and passwords are not in the repo; the owner provides them through the
environment. Without them, only the visitor role can be walked. Optionally narrow the
walk to the screens a change touched.

## 2. Prepare

Check the target answers (`curl -sI <base-url> | head -1`; a proxy 403 means the host is not
allowed, see `staging-check`). List the open issue titles once into
`<scratchpad>/role-walk/open-issues.txt`, one `#<n> <title>` per line, so the reviewer can mark
duplicates without searching GitHub:

```bash
gh issue list --repo Nikolaj2127/stellenwelt_v2 --state open --limit 200 --json number,title --jq '.[] | "#\(.number) \(.title)"'
```

## 3. Dispatch the reviewer

Use the `role-reviewer` agent with `model: "sonnet"`. The prompt names the role file, any
narrowing, the base URL, the work directory `<scratchpad>/role-walk/<role>`, the
open-issues file and the report path. Run it in the foreground; the next step needs the
report.

## 4. Check the report, then hand it over

Read it before passing it on. Drop a finding that names no page and no step, or that a
screenshot contradicts. Do not re-walk the site yourself; ask the reviewer to recheck a
doubtful finding.

Then tell the owner in a few lines: the role, the number of findings by kind and severity,
the two or three that matter most, the strongest idea, and the report's path. Ask which to
file. File each pick with the `todo` skill, citing the report.
