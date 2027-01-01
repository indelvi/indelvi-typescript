// Checks the observations and speech sounds that the libraries in every language share.
import { describe, expect, test } from 'vitest'
import observations from '../../../test-data/indelvi-dotnet/observations.json' with { type: 'json' }
import readings from '../../../test-data/indelvi-dotnet/speech-sound-readings.json' with { type: 'json' }
import sounds from '../../../test-data/indelvi-dotnet/speech-sounds.json' with { type: 'json' }
import {
  BehaviorFrequency,
  Completeness,
  ObservationError,
  readObservation,
  SpeechClarity,
  writeObservation,
} from '../src/index.ts'
import { SHAPES } from '../src/measure-type.ts'
import { readSpeechSound } from '../src/speech-sound.ts'

interface Case {
  readonly name: string
  readonly json: string
  readonly rejected?: boolean
  readonly reads?: Fields
  readonly writes?: string
}

/** What a case says that its JSON means. */
interface Fields {
  readonly type: string
  readonly id: number
  readonly time: string
  readonly recorded?: string
  readonly measure: number
  readonly parameter?: number | string
  readonly value: boolean | number | string
}

const cases: readonly Case[] = observations.cases

// JSON.parse keeps the last of two properties with one name, and a reader can't tell which property came first.
const ACCEPTED_HERE = new Set([
  ...['type', 'identifier', 'time', 'recording time', 'measure', 'parameter', 'value'].map(
    (name) => `the ${name} twice`,
  ),
  'the value twice, once with its name escaped',
  'two different values',
  'the type last',
])

const RATINGS: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  BehaviorFrequency,
  SpeechClarity,
  Completeness,
}

/** The observation of this package for the fields of a case, which has the names of .NET. */
function toObservation({ type, time, recorded, measure, value, ...fields }: Fields): unknown {
  const scale = Object.entries(RATINGS).find(([name]) => type.startsWith(name))?.[1]
  return {
    ...fields,
    type: type.replaceAll(/(?<=[a-z])(?=[A-Z])/g, '_').toLowerCase(),
    time: Date.parse(time),
    ...(recorded !== undefined && { recorded: Date.parse(recorded) }),
    measureId: measure,
    value: scale ? scale[String(value).toLowerCase()] : value,
  }
}

const read = (json: string): ReturnType<typeof readObservation> => readObservation(JSON.parse(json))

test('there is a case for every measure type', () => {
  const types = cases.filter(({ rejected }) => rejected !== true).map(({ json }) => read(json).type)
  expect(new Set(types)).toEqual(new Set(Object.keys(SHAPES)))
})

describe('reads and writes', () => {
  test.each(cases.filter(({ rejected }) => rejected !== true))('$name', ({ json, reads, writes = json }) => {
    const observation = read(json)
    expect(observation).toEqual(toObservation(reads as Fields))
    // Another JSON.parse gives text and numbers one form, such as 1.5 for 1.50. It keeps the order of properties.
    expect(JSON.stringify(writeObservation(observation))).toBe(JSON.stringify(JSON.parse(writes)))
  })
})

describe('refuses', () => {
  test.each(cases.filter(({ name, rejected }) => rejected === true && !ACCEPTED_HERE.has(name)))(
    '$name',
    ({ json }) => {
      expect(() => read(json)).toThrow(ObservationError)
    },
  )
})

test('accepts only the listed cases that .NET refuses', () => {
  const refused = new Set(cases.filter(({ rejected }) => rejected === true).map(({ name }) => name))
  expect([...ACCEPTED_HERE].filter((name) => !refused.has(name))).toEqual([])
  for (const { name, json } of cases) if (ACCEPTED_HERE.has(name)) expect(() => read(json)).not.toThrow()
})

describe('reads the speech sound of', () => {
  test.each(readings.cases)('$name', ({ text, sound, rejected }) => {
    expect(rejected === true).toBe(sound === undefined)
    expect(readSpeechSound(text)).toBe(sound)
  })

  test('each symbol, each sound with a name and each allophone in English', () => {
    const all = [
      ...sounds.symbols.map(({ symbol }) => symbol),
      ...sounds.sounds.map(({ sound }) => sound),
      ...sounds.phonemes.flatMap(({ allophones }) => allophones),
    ]
    expect(all.map(readSpeechSound)).toEqual(all)
  })
})
