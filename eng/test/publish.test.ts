import { execSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, type Server, type ServerResponse } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { text } from 'node:stream/consumers'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { publish } from '../publish.ts'
import type { Archive } from '../workspace.ts'

interface Document {
  readonly versions: Record<string, { readonly dist: { readonly shasum: string } }>
  readonly 'dist-tags': Record<string, string>
}

// Stands in for the feed. It keeps what npm publishes, and gives it back.
const documents = new Map<string, Document>()
// The package that each request was for, in order.
const requests: string[] = []
let server: Server
let registry: string
let folder: string

function answer(response: ServerResponse, status: number, json: unknown): void {
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(json))
}

beforeEach(async () => {
  documents.clear()
  requests.length = 0
  folder = mkdtempSync(join(tmpdir(), 'publish-test-'))
  server = createServer((request, response) => {
    void (async () => {
      const path = decodeURIComponent((request.url ?? '').replace('/npm/', ''))
      const body = await text(request)
      if (path.startsWith('@')) requests.push(path)
      if (path.startsWith('-/user/')) {
        const { password } = JSON.parse(body) as { password: string }
        answer(
          response,
          password === 'right' ? 201 : 401,
          password === 'right' ? { token: 'session' } : { error: password },
        )
      } else if (request.headers.authorization !== 'Bearer session') {
        answer(response, 401, {})
      } else if (request.method === 'PUT') {
        documents.set(path, JSON.parse(body) as Document)
        answer(response, 201, { ok: true })
      } else {
        answer(response, documents.has(path) ? 200 : 404, documents.get(path) ?? {})
      }
    })()
  })
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve)
  })
  registry = `http://127.0.0.1:${(server.address() as AddressInfo).port}/npm/`
})

afterEach(() => {
  server.close()
  rmSync(folder, { recursive: true })
})

function pack(version: string, content: string, name = 'one'): Archive {
  const source = join(folder, name)
  mkdirSync(source, { recursive: true })
  writeFileSync(join(source, 'package.json'), JSON.stringify({ name: `@example/${name}`, version, main: 'index.js' }))
  writeFileSync(join(source, 'index.js'), content)
  execSync(`npm pack --silent --pack-destination "${folder}"`, { cwd: source })
  return { name: `@example/${name}`, version, file: join(folder, `example-${name}-${version}.tgz`) }
}

test('publishes a package once', { timeout: 60_000 }, async () => {
  const archive = pack('0.1.0', 'export {}')
  await publish([archive], registry, 'right')
  const published = documents.get('@example/one')
  expect(Object.keys(published?.versions ?? {})).toEqual(['0.1.0'])
  expect(published?.['dist-tags']).toEqual({ latest: '0.1.0' })

  await publish([archive], registry, 'right')
  expect(documents.get('@example/one')).toBe(published)

  // The version is taken, so other contents under it are an error.
  await expect(publish([pack('0.1.0', 'export default 1')], registry, 'right')).rejects.toThrow('The feed has another')
})

test('tags a pre-release so that an install without a version ignores it', { timeout: 60_000 }, async () => {
  await publish([pack('0.2.0-rc.1', 'export {}')], registry, 'right')
  expect(documents.get('@example/one')?.['dist-tags']).toEqual({ preview: '0.2.0-rc.1' })
})

test('publishes one package after another, and none after a failure', { timeout: 60_000 }, async () => {
  const two = pack('0.1.0', 'export {}', 'two')
  await publish([pack('0.1.0', 'export {}'), two], registry, 'right')
  expect([...documents.keys()]).toEqual(['@example/one', '@example/two'])
  expect(requests.lastIndexOf('@example/one')).toBeLessThan(requests.indexOf('@example/two'))

  // The first package fails, because the feed has other contents. The second would need settings that are then deleted.
  documents.delete('@example/two')
  requests.length = 0
  await expect(publish([pack('0.1.0', 'export default 1'), two], registry, 'right')).rejects.toThrow(
    'The feed has another',
  )
  expect(requests).toEqual(['@example/one'])
})

test('says that the token is wrong without repeating it', async () => {
  const error = await publish([], registry, 'wrong').catch((reason: unknown) => reason)
  expect(String(error)).toBe('Error: The feed did not accept FEEDZ_PUBLISH_TOKEN. It answered 401.')
})
