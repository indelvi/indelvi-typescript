// Publishes the packages in artifacts/packages to the Indelvi feed on feedz.io. FEEDZ_PUBLISH_TOKEN holds a personal
// access token. A package that the feed already has is left alone, so a run that failed can be run again.
import { exec } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { promisify } from 'node:util'
import { listArchives, REGISTRY, type Archive } from './workspace.ts'

type Fetch = (path: string, init?: RequestInit) => Promise<Response>

/** @param registry The address of the feed, which ends with a slash. */
export async function publish(archives: readonly Archive[], registry: string, password: string): Promise<void> {
  const token = await signIn(async (path, init) => fetch(registry + path, init), password)
  const request: Fetch = async (path, init) =>
    fetch(registry + path, { ...init, headers: { authorization: `Bearer ${token}` } })

  const folder = mkdtempSync(join(tmpdir(), 'publish-'))
  const config = join(folder, 'npmrc')

  async function publishArchive(archive: Archive): Promise<void> {
    const { name, version, file } = archive
    if (await isPublished(request, archive)) {
      console.log(`${name} ${version} is on the feed.`)
      return
    }
    const tag = version.includes('-') ? 'preview' : 'latest'
    await promisify(exec)(
      `npm publish "${file}" --registry "${registry}" --tag ${tag} --ignore-scripts --userconfig "${config}"`,
      { env: { ...process.env, PUBLISH_SESSION_TOKEN: token } },
    )
    console.log(`Published ${name} ${version} as ${tag}.`)
  }

  try {
    // npm reads the token from its environment, so the file holds no secret.
    writeFileSync(config, `${registry.replace(/^https?:/, '')}:_authToken=\${PUBLISH_SESSION_TOKEN}\n`)
    for (const archive of archives) {
      // oxlint-disable-next-line no-await-in-loop -- One at a time, so that nothing still needs the file when it is deleted.
      await publishArchive(archive)
    }
  } finally {
    rmSync(folder, { recursive: true })
  }
}

// feedz.io takes a personal access token as the password of any user, and answers with the token that npm sends.
async function signIn(request: Fetch, password: string): Promise<string> {
  const name = 'publish'
  const response = await request(`-/user/org.couchdb.user:${name}`, {
    method: 'PUT',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ _id: `org.couchdb.user:${name}`, name, password, type: 'user', roles: [] }),
  })
  // The answer can repeat what was sent, so the message doesn't quote it.
  if (!response.ok) throw new Error(`The feed did not accept FEEDZ_PUBLISH_TOKEN. It answered ${response.status}.`)
  const { token } = (await response.json()) as { readonly token?: string }
  if (token === undefined || token === '') throw new Error('The feed accepted FEEDZ_PUBLISH_TOKEN but gave no token.')
  if (process.env['GITHUB_ACTIONS'] !== undefined) console.log(`::add-mask::${token}`)
  return token
}

async function isPublished(request: Fetch, { name, version, file }: Archive): Promise<boolean> {
  const response = await request(name.replace('/', '%2f'))
  if (response.status === 404) return false
  if (!response.ok) throw new Error(`The feed answered ${response.status} when asked for ${name}.`)
  const { versions = {} } = (await response.json()) as {
    readonly versions?: Readonly<Record<string, { readonly dist?: { readonly shasum?: string } }>>
  }
  const published = versions[version]
  if (!published) return false
  const shasum = createHash('sha1').update(readFileSync(file)).digest('hex')
  if (published.dist?.shasum !== shasum) throw new Error(`The feed has another ${name} ${version}.`)
  return true
}

if (import.meta.main) {
  const password = process.env['FEEDZ_PUBLISH_TOKEN']
  if (password === undefined || password === '') throw new Error('FEEDZ_PUBLISH_TOKEN is not set.')
  await publish(listArchives(), REGISTRY, password)
}
