# Agent instructions

<!-- BEGIN axiotypic/standards agents:shared v0.1.0 -->
## Shared conventions

Edit this synced block at its [source](https://github.com/axiotypic/standards/tree/main/standards/shared).
`check-agent-standards` rejects local edits. More specific repository instructions take precedence.

- **GitHub writing.** Before writing a commit message, issue, PR or comment, read
  [docs/agents/conventions.md](docs/agents/conventions.md). Before triaging, read
  [docs/agents/triage-labels.md](docs/agents/triage-labels.md).
- **Parallel work.** In a linked Git worktree or alongside other agents, use your own browser
  session and stop only processes you started. Change shared tools only when asked. Keep secrets
  and local settings in their original checkout.
- **Workflow pins.** Pin external `uses:` references to a full commit ID, of 40 or 64 characters,
  with the release in a comment, for example `owner/repo@<commit ID> # v1.2.3`.
  `check-agent-standards` reads the release of these standards from that comment.
- **Commit IDs.** They have 40 characters in some repositories and 64 in others. A script, check or
  record that reads one accepts both. Git cannot fetch or merge between the two formats, so compare
  files by their content.
- **pnpm.** Install pnpm itself, at the version `packageManager` names, and run `pnpm`. Do not use
  Corepack, which Node 26 does not include.
- **Code owners.** Name a person or a team that exists in `CODEOWNERS`. GitHub asks nobody to review
  for a name it does not know.
<!-- END axiotypic/standards agents:shared -->

This repository is public. Never add a private feed, package, repository name, URL, issue link or internal
identifier, and never commit a secret.

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. It has the commands and the rules for code.

- **Check your work:** run `pnpm check`. If you changed what a package does, also run `pnpm test:browsers`.
- **Public API:** run `pnpm api` after a change to what a package exports, and commit the `.api.md` file.
- **Same behavior as .NET:** a package gives the same results as its counterpart in
  [indelvi-dotnet](https://github.com/indelvi/indelvi-dotnet). Test it with the data in `test-data/`, which the .NET
  packages wrote. Do not edit those files by hand.
- **Identifiers:** applications store them, so a change must never give a different one.
- **Dependencies:** a package has none at run time but the others here, unless a maintainer agrees. Put every version in
  the catalog in `pnpm-workspace.yaml`.
- **Spelling:** use US English. Add a correct word to `cspell.yaml` rather than reword to avoid it.
- **Commits and pull requests:** use Conventional Commits, `type(scope): description`, with the package as the scope.
  Open pull requests as drafts.
- **AI authorship:** disclose it in pull requests and issues, never in files. Do not put a link to an AI session in a
  commit message, pull request or issue.
