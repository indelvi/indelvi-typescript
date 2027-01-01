// Copies the test cases that indelvi-dotnet shares from a checkout of it:
//
//   pnpm test-data ../indelvi-dotnet origin/main
//
// Without a commit, it copies the files as they are in the checkout, and records no commit. Use that only to try a
// change that isn't merged there yet.
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { basename, join } from 'node:path'

const target = join(import.meta.dirname, '../test-data/indelvi-dotnet')
const manifest = join(target, 'source.json')
const source = JSON.parse(readFileSync(manifest, 'utf8')) as {
  commit: string | null
  /** The path of each file in indelvi-dotnet. The copies share one folder, so no two can have the same name. */
  readonly files: readonly string[]
}

const [checkout, revision] = process.argv.slice(2)
if (checkout === undefined) throw new Error('Give the path of a checkout of indelvi-dotnet, and a commit or branch.')
const git = (...args: string[]): Buffer => execFileSync('git', ['-C', checkout, ...args])

const commit = revision === undefined ? null : git('rev-parse', '--verify', `${revision}^{commit}`).toString().trim()
for (const path of source.files) {
  writeFileSync(
    join(target, basename(path)),
    commit === null ? readFileSync(join(checkout, path)) : git('show', `${commit}:${path}`),
  )
}
source.commit = commit
writeFileSync(manifest, `${JSON.stringify(source, null, 2)}\n`)
console.log(`Copied ${source.files.length} files from ${commit ?? 'the working tree'}.`)
