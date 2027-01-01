# Contribute a change

For a bug, [open an issue](https://github.com/indelvi/indelvi-typescript/issues/new/choose) or go straight to a pull
request. For a feature or a change to a public API, open an issue first and wait until a maintainer agrees. For a security
problem, follow the [security policy](SECURITY.md) instead.

## Set up

Install [Node.js](https://nodejs.org) 26 and [pnpm](https://pnpm.io/installation), then:

```shell
pnpm install
pnpm check
```

`pnpm check` does what CI does, except for the browsers. The parts are:

| Command | What it does |
| --- | --- |
| `pnpm build` | Compiles the packages and checks the types of the tests and scripts |
| `pnpm lint` | Checks code, format, Markdown, spelling and unused code |
| `pnpm format` | Corrects the format, and what the linter can |
| `pnpm test` | Runs the tests in Node.js |
| `pnpm test:browsers` | Runs them in Chromium, Firefox and WebKit. First run `pnpm exec playwright install --only-shell`. |
| `pnpm check:packages` | Compares each public API with its record, then packs each package and checks the archive |
| `pnpm api` | Updates the records of the public APIs |

## Rules

- **Public API.** `packages/<name>/<name>.api.md` records what a package exports. After a build, run `pnpm api` and
  commit the change, so that a reviewer sees it.
- **Same behavior as .NET.** A package gives the same results as its counterpart in
  [indelvi-dotnet](https://github.com/indelvi/indelvi-dotnet). Where JavaScript can't, the package's README says so and
  a test covers it.
- **Identifiers.** Applications store them, so a change must never give a different one.
- **Dependencies.** A package has none at run time but the others here, unless a maintainer agrees. `pnpm-workspace.yaml`
  holds the version of each tool.
- **Modules.** The packages are ES modules alone, and import nothing from Node.js.
- **Errors.** A message says where a problem is. It never contains the data, which can be personal.
- **Tests.** A bug fix needs a test that fails without it.
- **Commits and pull requests.** Use [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/), with the
  package as the scope, such as `fix(observations): …`. Mark a breaking change with `!` and explain it in the body. If AI
  wrote any of a pull request, say so in its description.

`docs/agents`, the skills and some files at the root are copies from
[axiotypic/standards](https://github.com/axiotypic/standards), which a check in CI protects. Change them there.

## Test data from .NET

`test-data/indelvi-dotnet` holds cases that the libraries in every language share, and `source.json` names the commit that
they come from. To change a case, change it in indelvi-dotnet first. After it merges, copy the files from a checkout of
that repository:

```shell
pnpm test-data ../indelvi-dotnet origin/main
```

`test-data/recorded` holds what the published .NET packages do in cases that the shared files leave out, and each file
names the version. To add a case or move to a newer version, change `eng/test-data/record.cs`, then run it. It needs the
.NET 11 SDK, which nothing else here does:

```shell
pnpm test-data:recorded
```

If the shared files gain a case that is also recorded, remove the recorded one.

The list of symbols in `speech-sounds.json` is under CC BY 4.0. Its notice is
[THIRD-PARTY-NOTICES.txt](packages/observations/THIRD-PARTY-NOTICES.txt).

## Add a package

1. Copy `package.json` and `tsconfig.json` from `packages/elements`, and change the names.
2. Add the package to `references` in `tsconfig.json` and `tsconfig-tests.json`, and to the table in [README.md](README.md).
3. Write its `README.md`, then run `pnpm install`, `pnpm build` and `pnpm api`.

## Release a version

Every package shares one version, which follows [Semantic Versioning](https://semver.org). Before 1.0.0, a breaking
change or a feature raises the second number, and a fix raises the third. A version that people should try before it is
final ends in `-preview.1` or `-rc.1`, and so on.

Before the first release, an owner of the repository sets up these:

- A ruleset for tags that match `v*`, which lets only maintainers create, move or delete one. The tag starts the release,
  so without this anyone who can push could publish.
- An environment named `release` that accepts only `v*` tags. Its secret `FEEDZ_PUBLISH_TOKEN` holds the token of the feed.

For each release:

1. Run `pnpm version:set <version>`, and merge that change.
2. Run the Publish workflow by hand on `main`. It checks everything, including that the version is new, and publishes
   nothing.
3. Tag the commit on `main` as `v<version>` and push the tag. The workflow publishes every package and creates the GitHub
   release.
4. Describe each breaking change in the release notes, and say how to update code.

`pnpm add` without a version installs the last full release. It installs a preview only for `@preview`. If the workflow
fails part of the way, run its failed jobs again. It leaves alone what the feed already has.
