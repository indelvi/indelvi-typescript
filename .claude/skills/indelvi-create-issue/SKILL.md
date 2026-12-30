---
name: indelvi-create-issue
description: Create a GitHub issue in this repository, following the shared conventions and the repository's own issue steps. Use when asked to file an issue, bug or task.
---

<!-- Copied from axiotypic/standards standards/shared/skills/create-issue/SKILL.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. -->

# Create an issue

Follow `AGENTS.md` for where to file and `docs/agents/conventions.md` for issue format and
metadata. Apply any more specific steps in `docs/agents/skills/indelvi-create-issue.md`.

1. Search open and closed issues first, and reuse a matching one instead of filing a duplicate.
2. Name the affected system and, where relevant, environment. Distinguish observations from
   suspected causes.
3. Use the matching issue template's sections when composing the body.
4. For a security issue, describe the flaw, its location, the risk and a suggested fix. Omit
   details an attacker could use.
5. Verify the published issue's type, labels, assignee and relationships. Return its URL.
