// Every package shares one version.
//
//   pnpm version:set 0.2.0          Writes the version into each package.json.
//   node eng/version.ts check       Checks that they agree. With a tag, checks that it names the version and that the
//                                   version is above every earlier release.
import { execFileSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { listPackages, readManifest, root } from './workspace.ts'

const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?:-(preview|rc)\.([1-9]\d*))?$/

/** Gets the parts of a version, in the order that compares two versions. */
export function parseVersion(version: string): readonly number[] {
  const match = VERSION.exec(version)
  if (!match) throw new Error(`"${version}" isn't a version such as 0.2.0, 0.2.0-preview.1 or 0.2.0-rc.1.`)
  const [, major, minor, patch, label, count = 0] = match
  const stage = label === undefined ? 2 : ['preview', 'rc'].indexOf(label)
  return [major, minor, patch, stage, count].map(Number)
}

/** Whether `version` comes after `other`. */
export function isAfter(version: string, other: string): boolean {
  const right = parseVersion(other)
  const difference = parseVersion(version)
    .map((part, i) => part - (right[i] ?? 0))
    .find((part) => part !== 0)
  return difference !== undefined && difference > 0
}

/** Checks a tag against the version and the tags of earlier releases. */
export function checkTag(tag: string, version: string, tags: readonly string[]): void {
  if (tag !== `v${version}`) throw new Error(`The tag ${tag} doesn't name the version ${version}.`)
  const later = tags.filter((other) => other !== tag).find((other) => !isAfter(version, other.slice(1)))
  if (later !== undefined) throw new Error(`The version ${version} isn't above the release ${later}.`)
}

function set(version: string): void {
  parseVersion(version)
  for (const folder of [root, ...listPackages().map((item) => item.folder)]) {
    const path = join(folder, 'package.json')
    const text = readFileSync(path, 'utf8')
    writeFileSync(path, text.replace(/^( {2}"version": ")[^"]*"/m, `$1${version}"`))
  }
}

function check(tag: string | undefined): void {
  const { version } = readManifest(root)
  parseVersion(version)
  for (const { manifest } of listPackages()) {
    if (manifest.version !== version)
      throw new Error(`${manifest.name} has the version ${manifest.version}, not ${version}.`)
  }
  if (tag !== undefined && tag !== '') {
    checkTag(
      tag,
      version,
      execFileSync('git', ['tag', '--list', 'v*'], { cwd: root, encoding: 'utf8' }).split('\n').filter(Boolean),
    )
  }
  console.log(version)
  const output = process.env['GITHUB_OUTPUT']
  if (output !== undefined) appendFileSync(output, `version=${version}\n`)
}

if (import.meta.main) {
  const [command, argument] = process.argv.slice(2)
  if (command === 'set' && argument !== undefined) set(argument)
  else if (command === 'check') check(argument)
  else throw new Error('Give "set <version>" or "check [tag]".')
}
