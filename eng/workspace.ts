import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

export const root: string = join(import.meta.dirname, '..')

/** The feed that holds every release. Each package also names it, in publishConfig. */
export const REGISTRY = 'https://f.feedz.io/indelvi/indelvi-typescript/npm/'

export interface Manifest {
  readonly name: string
  readonly version: string
  readonly private?: boolean
}

export interface Package {
  readonly folder: string
  readonly manifest: Manifest
}

export function readManifest(folder: string): Manifest {
  return JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8')) as Manifest
}

/** Gets every package in packages/. */
export function listPackages(): readonly Package[] {
  return globSync('packages/*/package.json', { cwd: root })
    .toSorted()
    .map((path) => join(root, dirname(path)))
    .map((folder) => ({ folder, manifest: readManifest(folder) }))
}

export interface Archive {
  readonly name: string
  readonly version: string
  readonly file: string
}

/** Gets the archive of each package that is published, under the name that pnpm pack gives it. */
export function listArchives(): readonly Archive[] {
  return listPackages()
    .filter(({ manifest }) => manifest.private !== true)
    .map(({ manifest: { name, version } }) => ({
      name,
      version,
      file: join(root, 'artifacts/packages', `${name.replace('@', '').replace('/', '-')}-${version}.tgz`),
    }))
}
