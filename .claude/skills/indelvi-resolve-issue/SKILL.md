---
name: indelvi-resolve-issue
description: Verify a reported issue in this repository, implement a focused fix, validate it and prepare a draft PR. Use when asked to resolve or work on a GitHub issue.
---

<!-- Copied from axiotypic/standards standards/shared/skills/resolve-issue/SKILL.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. -->

# Resolve an issue

Follow `AGENTS.md` and apply any more specific steps in
`docs/agents/skills/indelvi-resolve-issue.md`.

Use read-only queries for live systems. Leave deployment to the documented operator path.

## Check the claim

1. Separate what the reporter observed from the claimed cause and the proposed fix.
2. Confirm the symptom with the evidence available: a failing test, logs, metrics or read-only
   state. Name the test, query or log line that showed it. If you cannot reach it, say what the
   source and tests prove and what is still unchecked.
3. Trace the cause, in other repositories too: `docs/agents/repositories.md`, where a repository
   has it, says which owns what. Check whether the issue is already fixed, intermittent, limited to
   one environment or filed in the wrong repository.

If the evidence disproves the claim, stop and report what you found and the next step.

## Fix it and open the PR

1. Settle the deployment order and the rollback before you write code.
2. Write a test that reaches the cause and watch it fail before you fix anything. If no test can
   reach it, say so in the PR rather than adding one that would pass either way.
3. Fix the cause you verified, which may not be the fix the issue proposes.
4. Review the final diff with [indelvi-code-review](../indelvi-code-review/SKILL.md) and address the
   findings.
5. Open a draft with [indelvi-create-pr](../indelvi-create-pr/SKILL.md). Explain the cause you found and
   what the code now does.

Report which checks ran locally and which against live systems. Comment on the issue only when
asked.
