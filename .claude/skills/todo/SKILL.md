---

name: todo
description: Capture a new todo as a GitHub issue in Nikolaj2127/stellenwelt_v2 without touching the working tree; use when the user says "note that", "add a todo", "remember to", "file that for later", or when something out of scope turns up mid-task.
---

# Capturing a todo

GitHub Issues in `Nikolaj2127/stellenwelt_v2` are the only todo list. Capturing costs one
command and touches nothing in the working tree, so it never widens the diff of whatever
is being worked on.

```bash
gh issue create --repo Nikolaj2127/stellenwelt_v2 --label needs-triage --title "..." --body "$(cat <<'EOF2'
## Context

What was observed, where (file:line if known), and why it matters.
If it came up while doing something else, say what.
EOF2
)"
```

In a cloud session `gh issue create` can fail with a 403 (it uses GraphQL). Use the GitHub
MCP `issue_write` tool instead, with the same title, body and label.

## What makes a good capture

Whoever triages this has none of today's context. Two sentences beat a title alone.

- **Title:** imperative and specific. "Fix the filter" is useless in a week; "Region filter
  returns nothing for listings created before migration 0005" can be acted on.
- **Body:** a `## Context` section with the observation and the evidence. The item's
  reasoning will grow there.
- **Always `needs-triage`, and no priority or size.** Those are set at triage, against the
  whole list. A guess made in passing becomes an anchor.
- Add `owner` only when it clearly needs a credential, a console, a business decision or a
  lawyer. Check the label exists first: `gh label list --repo Nikolaj2127/stellenwelt_v2`.

## When to use it

- The item is out of scope for what is being worked on now. Capture it and carry on.
- The user says to remember something, even in passing.
- Not for a one-line fix that is already in scope: make the fix.
- Not for a vague feeling that code could be nicer. An item nobody can act on is noise.

Search first for an existing issue about the same symptom
(`gh search issues --repo Nikolaj2127/stellenwelt_v2 --state open "<words>"`).

Say the issue number back to the user, and say it is **captured, not yet triaged**.
`triage-todos` labels it.
