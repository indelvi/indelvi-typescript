import { describe, expect, test } from 'vitest'
import { checkRelease, isAfter, parseVersion } from '../version.ts'

test('versions are in the order that semantic versioning gives', () => {
  const versions = [
    '0.1.0-preview.2',
    '0.1.0-preview.10',
    '0.1.0-rc.1',
    '0.1.0',
    '0.1.1',
    '0.2.0-preview.1',
    '0.10.0',
    '1.0.0',
  ]
  for (const [i, version] of versions.entries()) {
    expect(versions.filter((other) => isAfter(version, other))).toEqual(versions.slice(0, i))
  }
})

test.each(['1.0', 'v1.0.0', '1.0.0-beta.1', '1.0.0-rc.0', '1.0.0-rc', '1.0.0+build', '01.2.3', '1.02.3', '1.2.03'])(
  '%s is not a version',
  (version) => {
    expect(() => parseVersion(version)).toThrow("isn't a version")
  },
)

describe('checkRelease', () => {
  test('accepts the next version, with its tag or before it has one', () => {
    expect(() => checkRelease('0.2.0', ['v0.1.0', 'v0.2.0', 'v0.2.0-rc.1'], 'v0.2.0')).not.toThrow()
    expect(() => checkRelease('0.2.0', ['v0.1.0', 'v0.2.0-rc.1'])).not.toThrow()
  })

  test('refuses a tag for another version', () => {
    expect(() => checkRelease('0.2.1', [], 'v0.2.0')).toThrow("doesn't name the version 0.2.1")
  })

  test('refuses a version below a release', () => {
    expect(() => checkRelease('0.2.0', ['v0.3.0'], 'v0.2.0')).toThrow("isn't above the release v0.3.0")
  })

  test('refuses a version that is already released, when a rehearsal checks it without a tag', () => {
    expect(() => checkRelease('0.2.0', ['v0.1.0', 'v0.2.0'])).toThrow("isn't above the release v0.2.0")
  })

  test('ignores a tag that names no version', () => {
    expect(() => checkRelease('0.1.0', ['v0.1', 'v9', 'vNext', 'v0.1.0'], 'v0.1.0')).not.toThrow()
    expect(() => checkRelease('0.1.0', ['v0.1', 'v0.1.0'], 'v0.1')).toThrow("doesn't name the version 0.1.0")
  })
})
