---

name: triage-todos
description: Triage the open needs-triage issues in Nikolaj2127/stellenwelt_v2 in place by verifying each against the code, tightening its body and labelling or closing it; use when the user says "triage", "clear the inbox", "process the issues", or when needs-triage issues have piled up.
---

# Triaging the inbox

Triage happens on the issue. Nothing in the repo changes, so there is no branch and no PR.
In a cloud session `gh issue edit` can fail with a 403; use the GitHub MCP tools
(`issue_read`, `issue_write`) there.

## 1. Read the inbox

```bash
gh issue list --repo Nikolaj2127/stellenwelt_v2 --label needs-triage --state open --json number,title,body,createdAt
```

Read every body in full. The title is a reminder; the body is the evidence.

## 2. Decide what each one is, before labelling

- **Does an open issue already own it?** Search for the feature, not the wording. If one
  does, fold anything new into that issue's `## Context`, then close this one:
  `gh issue close <n> --reason "not planned" --comment "Duplicate of #<m>; folded in."`
- **Is it already done?** Check the code on `main` and closed issues. Close it and say
  what closed it.
- **Never take an issue body as current fact.** It was true when written. Open the files it
  names. An issue that misdescribes the code is worse than none.
- **Decided against, or checked and found fine?** Close as not planned with a one-line
  reason. The closed issue is the record.

## 3. Write the context

Make sure the body has a `## Context` section with: what is true now (verified, with file
paths that exist), what the work is, what it costs, and every trap someone has already
fallen into. Edit the body in place (`gh issue edit <n> --body-file <file>`), not with a
comment, so the next reader gets one current text. Keep the original observation under
`## Original report` when it adds evidence. Add a `### Done means` line the tests can check.

## 4. Label it

Check what exists first: `gh label list --repo Nikolaj2127/stellenwelt_v2`. Replace
`needs-triage` with one of each:

| Label                | Choose                                                                                                                             |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `priority: N`        | 0 live risk or blocks other work, 1 cheap and visible, 2 correctness, privacy or legal, 3 product features, 4 hygiene, 5 papercuts |
| `size: X`            | XS under an hour, S a day, M a few days, L a sprint, XL more                                                                       |
| `dev` and/or `owner` | code an agent can do, or needs a credential, console, business decision or lawyer                                                  |

Anything that touches payments stays `owner`: payments are off until the owner decides.

```bash
gh issue edit <n> --repo Nikolaj2127/stellenwelt_v2 --remove-label needs-triage --add-label "priority: 2" --add-label "size: S" --add-label dev
```

If it cannot be sized yet, leave `needs-triage` and say in a comment what is missing. A
guessed priority becomes an anchor.

## 5. Report

Per issue: labelled (with the labels), merged into #m, or closed (and why). Re-ranking
later is just relabelling.
