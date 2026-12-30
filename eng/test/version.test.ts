import { describe, expect, test } from 'vitest'
import { checkTag, isAfter, parseVersion } from '../version.ts'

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

describe('checkTag', () => {
  test('accepts the next version', () => {
    expect(() => checkTag('v0.2.0', '0.2.0', ['v0.1.0', 'v0.2.0', 'v0.2.0-rc.1'])).not.toThrow()
  })

  test('refuses a tag for another version', () => {
    expect(() => checkTag('v0.2.0', '0.2.1', [])).toThrow("doesn't name the version 0.2.1")
  })

  test('refuses a version below a release', () => {
    expect(() => checkTag('v0.2.0', '0.2.0', ['v0.3.0'])).toThrow("isn't above the release v0.3.0")
  })
})
