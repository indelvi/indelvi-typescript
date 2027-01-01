// Checks that this package reads and writes what .NET does.
import { describe, expect, test } from 'vitest'
import data from '../../../test-data/indelvi-dotnet/observations.json' with { type: 'json' }
import sounds from '../../../test-data/indelvi-dotnet/speech-sounds.json' with { type: 'json' }
import { ObservationError, readObservation, writeObservation } from '../src/index.ts'
import { readSpeechSound } from '../src/speech-sound.ts'

interface Case {
  readonly name: string
  readonly json: string
  readonly writes?: string
  readonly rejected?: boolean
}

const cases: readonly Case[] = data.cases

// JSON.parse gives the same number for 10.0 and 10, takes the last of two properties with one name, and loses nothing
// else that .NET checks.
const ACCEPTED_HERE = new Set([
  ...['10.0', '1e1'].flatMap((v) => [`behavior frequency: ${v}`, `speech clarity: ${v}`, `completeness: ${v}`]),
  ...['-0', '1.0', '1e3'].map((v) => `count: ${v}`),
  ...['word', 'sentence', 'checklist item', 'measure'].map((name) => `${name}: 100000000001.0`),
  'identifier: 1.0',
  'time: 946684800000.0',
  'time: 1e12',
  'type: 101.0',
  ...['d', 'i', 't', 'm', 'p', 'v'].map((name) => `${name} twice`),
  'the type last',
])

// JSON.parse rounds the first to 1000000000000. .NET rounds the second to zero.
const REJECTED_HERE = new Set(['amount: 999999999999.9999999999999999', 'amount: -1e-30'])

// .NET rounds an amount to 28 decimal places.
const UNCHANGED_HERE = new Set(['amount: 1e-30', 'amount: 5e-324'])

const roundTrip = (json: string): string => JSON.stringify(writeObservation(readObservation(JSON.parse(json))))

test('the lists of differences name real cases', () => {
  const names = new Set(cases.map(({ name }) => name))
  expect([...ACCEPTED_HERE, ...REJECTED_HERE, ...UNCHANGED_HERE].filter((name) => !names.has(name))).toEqual([])
})

describe('reads and writes', () => {
  const accepted = cases.filter(({ name, rejected }) => rejected !== true && !REJECTED_HERE.has(name))
  test.each(accepted)('$name', ({ name, json, writes = json }) => {
    // Another JSON.parse gives numbers one form, such as 1.5 for 1.50. It keeps the order of properties.
    expect(roundTrip(json)).toBe(JSON.stringify(JSON.parse(UNCHANGED_HERE.has(name) ? json : writes)))
  })
})

describe('refuses', () => {
  const refused = cases.filter(
    ({ name, rejected }) => (rejected === true && !ACCEPTED_HERE.has(name)) || REJECTED_HERE.has(name),
  )
  test.each(refused)('$name', ({ json }) => {
    expect(() => roundTrip(json)).toThrow(ObservationError)
  })
})

test.each(cases.filter(({ name }) => ACCEPTED_HERE.has(name)))('accepts $name, which .NET refuses', ({ json }) => {
  expect(() => roundTrip(json)).not.toThrow()
})

describe('reads the speech sounds of .NET', () => {
  test('from each of the 65,536 single characters', () => {
    const characters = Array.from({ length: 0x10000 }, (_, code) => String.fromCharCode(code))
    const read = characters.map((text) => ({ text, sound: readSpeechSound(text) }))
    expect(read.filter(({ sound }) => sound !== undefined)).toEqual(sounds.characters)
  })

  test('from texts that it has to split or join, or refuse', () => {
    expect(sounds.texts.map(({ text }) => ({ text, sound: readSpeechSound(text) ?? null }))).toEqual(sounds.texts)
  })

  test('and changes none of them when it reads them again', () => {
    const all = [...sounds.characters, ...sounds.texts].flatMap(({ sound }) => sound ?? [])
    expect(all.map(readSpeechSound)).toEqual(all)
  })
})
