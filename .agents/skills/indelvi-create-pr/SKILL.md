---
name: indelvi-create-pr
description: Create or update a draft pull request in this repository, following the shared conventions and the repository's own PR steps. Use when asked to open a PR or prepare a change for review.
---

<!-- Copied from axiotypic/standards standards/shared/skills/create-pr/SKILL.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. -->

# Create a pull request

Follow `AGENTS.md` and `docs/agents/conventions.md` for PR format and policy. Apply any more
specific steps in `docs/agents/skills/indelvi-create-pr.md`.

1. Use the repository's PR template if present. List checks that failed or were skipped.
2. Open a draft PR, or update the title and body of the branch's existing PR.
3. Apply any deployment label the repository's `AGENTS.md` names.
4. Verify the PR's title, draft state, assignee, labels and body. Return its URL and any
   post-merge operator steps.
