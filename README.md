# indelvi-typescript

Indelvi's open-source TypeScript libraries for browsers and Node.js. They give the same results as the .NET libraries in
[indelvi-dotnet](https://github.com/indelvi/indelvi-dotnet), so that an app and its server can share data.

| Package | What it does |
| --- | --- |
| [`@indelvi/elements`](packages/elements/README.md) | Derives the identifiers of words, sentences, their meanings and checklist items |
| [`@indelvi/observations`](packages/observations/README.md) | Creates observations of development, and reads and writes their JSON |

The packages have not reached version 1.0.0, so a new release can change an API. The
[release notes](https://github.com/indelvi/indelvi-typescript/releases) describe each breaking change.

## Install a package

Until version 1.0.0, the packages are on a public feed on feedz.io, not on npmjs.com. The feed needs no sign-in. Tell
your package manager to use it for this scope. With pnpm or npm, add this line to `.npmrc`, next to your `package.json`:

```ini
@indelvi:registry=https://f.feedz.io/indelvi/indelvi-typescript/npm/
```

Then add the package:

```shell
pnpm add @indelvi/observations
```

All packages share one version. If you use several, give them all the same version. Only the latest release is supported.

## What the packages need

- A bundler or runtime that takes ES modules. The packages have no CommonJS build.
- Browsers and runtimes that support ES2023. The tests run in Node.js 26, Chromium, Firefox and WebKit.
- For the types, TypeScript 6 or later, with `moduleResolution` set to `bundler`, `node16` or `nodenext`.

[axiotypic-typescript](https://github.com/axiotypic/axiotypic-typescript) has the libraries for data frames.

## Contribute

See the [contributor guide](CONTRIBUTING.md) and the [security policy](SECURITY.md). The code has the
[MIT license](LICENSE). A package with material from someone else also has a `THIRD-PARTY-NOTICES.txt`.
