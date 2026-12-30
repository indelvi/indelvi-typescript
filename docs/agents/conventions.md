<!-- Copied from axiotypic/standards standards/shared/docs/conventions.md at v0.1.0. Change it there; the check-agent-standards action fails on local edits. If docs/agents/guides/conventions.md exists, read it too: it adds to this guide and wins where it is more specific. -->

# Commits, issues and pull requests

Follow these conventions in every repository. More specific rules in the repository's `AGENTS.md` or
`docs/agents/issue-tracker.md` take precedence.

## Where issues live

- File issues in the repository named by `AGENTS.md`. Use the current repository by default.
- Track feature requests and triage state on issues.
- GitHub shares one number space across issues and PRs. Resolve an ambiguous `#N` with
  `gh pr view N`, then fall back to `gh issue view N`.
- Link across repositories with `owner/repo#N`.

## Titles

Commit subjects and PR titles use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/),
`type(scope): description`. The types are `feat`, `fix`, `build`, `chore`, `ci`, `docs`, `perf`,
`refactor`, `revert`, `style` and `test`. A squash merge uses the PR title as its commit subject.

- The scope names the component, plane or subsystem that the repository's `AGENTS.md` describes.
  Omit it for a change across the whole repository.
- Write an imperative, lowercase description without a full stop, in about 72 characters, such as
  `fix(identity): rotate the session cookie on sign-in`.
- Mark a breaking change to a published interface with `!`. Published interfaces include packages,
  API contracts, CLI commands, script parameters, chart values, module inputs and action inputs.
  Explain the migration in the body, with a `BREAKING CHANGE:` footer when it needs one.
- Never put an issue number in the subject.
- Automation follows the same form, such as `chore(release): …` and `chore(deps): …`.
- Leave historical subjects as they are.

**Issue titles are one plain sentence** that names the problem or the result wanted. Put the type
and area in metadata, never as a `[component]`, `component:` or Conventional Commit prefix.

## Issue metadata

Use the native metadata that the organisation sets up for every repository:

- **Type:** `Bug`, `Feature` or `Task`, on every issue.
- **Priority:** `Urgent`, `High`, `Medium` or `Low`. Set it during triage, and leave it unset
  rather than guess.
- **Relationships:** a parent and sub-issues for a tracking issue, and blocked-by or blocking for
  dependencies, instead of a task list or a "Blocked by #N" line. Both work across repositories.

Use `gh label list` to find labels for the area or component, `environment/<env>`, `security`
and [triage state](triage-labels.md). Set types, fields and labels explicitly. Keep legacy
`bug` and `enhancement` labels on existing issues. Use native types for new issues and keep
`documentation` and `question` as labels.

## Bodies

- Assign the issue or pull request to the person you are working for.
- Keep bodies short. Link related issues and PRs instead of repeating their context.
- With `gh`, pass Markdown bodies using `--body-file`.
- Never include secrets, tokens, private keys, connection strings, or tenant and object IDs. Use
  obvious placeholders.

## Pull requests

- **Branches.** Work on a task branch, never the default branch or a release branch. Keep one
  concern per PR.
- **Base.** Target the default branch. Where the repository has release branches, cherry-pick fixes
  to them afterwards; target a release branch directly only for a change confined to it.
- **Drafts.** Open PRs as drafts (`gh pr create --draft`). An App that only raises versions may
  open its PRs ready for review and enable auto-merge. A change to code requires the usual
  approval.
- **Reviews and ready.** Request reviews, and mark a PR ready (`gh pr ready <number>`), only when
  the person you are working for asks, unless the repository's `AGENTS.md` says otherwise. In most
  repositories, marking a PR ready starts CI.
- **Issue links.** In a PR to the default branch, write `Closes #N` for each issue it resolves, even
  when deployment is still to come. Write `Refs #N` for partial fixes and related work, and say
  what remains. GitHub ignores closing keywords in PRs to other branches, so use `Refs #N` there,
  and close the issue by hand after merge if its whole scope is done.
- **Deployment.** Every PR has a section headed exactly `## Deployment`, which a check reads:
  - `None.`, with a reason, when merging deploys nothing and needs no operator;
  - otherwise, ordered steps an operator can follow: prerequisites, environments and regions,
    commands, verification and rollback. Include schema, configuration, secret, feature-flag and
    ordering dependencies.

  The repository's `AGENTS.md` names any deployment labels it uses.

## AI authorship disclosure

Start any AI-drafted PR body, issue body, comment or review reply with this callout. Name the
tool and exact model as reported by the tool.

```markdown
> [!NOTE]
> Drafted by an LLM-based AI tool (<tool> / <model>).
```

Keep any footer or `Co-Authored-By:` trailer the tool adds. Source, configuration and
documentation files carry no authorship comments or callouts.

## Type, priority and relationships

`gh issue create` and `gh issue edit` set these, and need a current `gh`. If a flag is missing,
check `gh issue edit --help`.

- **Type:** `gh issue edit <number> --type Feature`, or `--remove-type`.
  `gh api '/orgs/{owner}/issue-types' --jq '.[].name'` lists the types enabled.
- **Hierarchy:** `gh issue create --parent <number>`, and
  `gh issue edit <parent> --add-sub-issue <number>,<number>`, `--remove-sub-issue` and
  `--remove-parent`.
- **Dependencies:** `gh issue edit <number> --add-blocked-by <blocker>` and
  `--add-blocking <blocked>`, with matching `--remove-*` flags. Each takes a number or a URL, so
  an issue can be blocked by one in another repository.
- **Read them:**
  `gh issue view <number> --json issueType,parent,subIssues,subIssuesSummary,blockedBy,blocking`.
  `blockedBy` lists closed blockers too, so check each one's `state`.
- **Field values** such as `Priority` have no CLI flag. Set them over REST:

  ```bash
  field=$(gh api '/orgs/{owner}/issue-fields' --jq '.[] | select(.name == "Priority") | .id')
  printf '{"issue_field_values":[{"field_id":%s,"value":"High"}]}' "$field" |
    gh api --method POST '/repos/{owner}/{repo}/issues/<number>/issue-field-values' --input -
  ```

  `gh` fills in `{owner}` and `{repo}` from the repository you are in. `GET` on the same path
  reads an issue's values, and `DELETE .../issue-field-values/<field-id>` clears one.
  `gh issue list --search` cannot filter by field values, so read them per issue.

## Skill terminology

- "Publish to the issue tracker" means create a GitHub issue.
- "Fetch the relevant ticket" means `gh issue view <number> --comments`.
- When a skill names a triage role, use the label in [triage-labels.md](triage-labels.md).
