---
name: indelvi-code-review
description: Review a local change or a GitHub pull request in this repository, including its effect on running services, its contracts and its deployment handoff. Use when asked to review a change or a PR.
---

<!-- Copied from axiotypic/standards standards/shared/skills/code-review/SKILL.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. -->

# Review a change

Read `AGENTS.md` and any review directives in `.github/copilot-instructions.md`. Apply any more
specific checks in `docs/agents/skills/indelvi-code-review.md`.

## Form your own view first

Read the diff before the author's account. For a local change, include staged and unstaged edits.

Trace callers and consumers, in other repositories too: `docs/agents/repositories.md`, where a
repository has it, says where they live.
Check history for reverts and earlier attempts. Verify claims in the PR body, linked issues and
existing reviews against the diff and its callers.

## Check what the diff does not show

As well as correctness and security, ask:

- **Running services.** Could the change break a running version, a consumer or another region
  while old and new versions overlap? Is rollback safe?
- **Contracts.** Do API, package, schema and event changes follow the repository's versioning
  rules? Is a breaking change marked with `!`?
- **Validation.** What do the tests and live checks each prove, and what is still unchecked?
- **Deployment.** Could an operator deploy, verify and roll back from the PR's `## Deployment`
  section alone? Do the section and the issue links follow
  "Pull requests" in `docs/agents/conventions.md`?

## Report findings

Summarise whether the problem is verified and the approach is sound. List findings by severity
and distinguish required fixes, suggestions and open questions. Report repeated findings once
and leave CI-checked formatting to CI.

Report to the person you are working for. Post a review or comment on GitHub only when asked, as
"AI authorship disclosure" in `docs/agents/conventions.md` describes.
