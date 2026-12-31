import { getWordId, type SentenceId } from '@indelvi/elements'
import * as fc from 'fast-check'
import { describe, expect, expectTypeOf, test } from 'vitest'
import {
  createObservation,
  ObservationError,
  readObservation,
  SpeechClarity,
  writeObservation,
  type Answer,
  type BehaviorFrequency,
  type MeasureType,
  type Observation,
} from '../src/index.ts'

const MINUTE = 60_000
const now = Date.UTC(2026, 11, 30, 12)
const measureId = 203189995833
const word = getWordId({ meaning: 334926270592, word: 'run', language: 'en-GB' })
const clear = { type: 'speech_clarity_word', measureId, parameter: word, value: SpeechClarity.clear } as const

describe('creates', () => {
  test('an observation of now, which has no other time of recording', () => {
    const observation = createObservation(clear, now)
    expect(observation).toEqual({ ...clear, id: expect.any(Number) as number, time: now })
    expect(observation).not.toHaveProperty('recorded')
  })

  test('an observation of earlier, recorded now', () => {
    const time = now - 90 * MINUTE
    expect(createObservation({ ...clear, time }, now)).toMatchObject({ time, recorded: now })
  })

  test('an observation at the current time of the device', () => {
    const before = Date.now()
    const { time } = createObservation({ type: 'binary', measureId, value: true })
    expect(time).toBeGreaterThanOrEqual(before)
    expect(time).toBeLessThanOrEqual(Date.now())
  })

  test('a different identifier each time, that every reader can hold', () => {
    const ids = Array.from({ length: 1000 }, () => createObservation(clear, now).id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(ids.every((id) => Number.isSafeInteger(id) && id > 0)).toBe(true)
    // With 53 random bits, 1000 numbers that are all in the lower half would be a fault.
    expect(Math.max(...ids)).toBeGreaterThan(Number.MAX_SAFE_INTEGER / 2)
  })

  test('nothing more than a minute ahead of the clock, or before 2000', () => {
    expect(createObservation({ ...clear, time: now + MINUTE }, now).time).toBe(now + MINUTE)
    expect(() => createObservation({ ...clear, time: now + MINUTE + 1 }, now)).toThrow('"time"')
    expect(() => createObservation({ ...clear, time: Date.UTC(1999, 11, 31) }, now)).toThrow('"time"')
    expect(() => createObservation({ ...clear, time: NaN }, now)).toThrow('"time"')
  })
})

describe('a speech sound', () => {
  const sound = { type: 'binary_speech_sound', measureId, value: true } as const

  test('has its standard characters, in the observation and in its JSON', () => {
    const observation = createObservation({ ...sound, parameter: '\u00e3' }, now)
    expect(observation.parameter).toBe('a\u0303')
    expect(writeObservation({ ...observation, parameter: '\u00e3' }).p).toBe('a\u0303')
    expect(readObservation({ ...writeObservation(observation), p: '\u00e3' })).toEqual(observation)
  })

  // In order: the letter g of a keyboard, no text, nine symbols and half of a surrogate pair.
  test.each(['g', '', 'ppppppppp', '\ud835'])('is refused as %j, with no word of what it was', (parameter) => {
    const message = '"parameter": expected a speech sound of 1 to 8 symbols of the International Phonetic Alphabet.'
    expect(() => createObservation({ ...sound, parameter }, now)).toThrow(new ObservationError(message))
  })
})

test('an earlier observation keeps its two times in JSON', () => {
  const observation = createObservation({ ...clear, time: now - MINUTE }, now)
  const json = JSON.stringify(writeObservation(observation))
  expect(json).toBe(
    `{"d":3012,"i":${observation.id},"t":${now - MINUTE},"r":${now},"m":203189995833,"p":819665079228,"v":90}`,
  )
  expect(readObservation(JSON.parse(json))).toEqual(observation)
})

test('any observation reads back from JSON as it was', async () => {
  const id = fc.integer({ min: 100000000001, max: 999999999999 })
  const parameters = { speech_sound: fc.constantFrom('p', 't\u0361\u0283'), word: id, sentence: id, checklist_item: id }
  const values = {
    binary: fc.boolean(),
    behavior_frequency: fc.constantFrom(0, 10, 50, 90),
    speech_clarity: fc.constantFrom(10, 50, 90),
    completeness: fc.constantFrom(10, 50, 90),
  }
  const answers: fc.Arbitrary<object>[] = [
    fc.record({ type: fc.constant('count'), value: fc.maxSafeNat() }),
    fc.record({ type: fc.constant('amount'), value: fc.double({ min: 0, max: 999999999999, noNaN: true }) }),
  ]
  for (const [kind, value] of Object.entries(values)) {
    answers.push(fc.record({ type: fc.constant(kind), value }))
    for (const [item, parameter] of Object.entries(parameters)) {
      answers.push(fc.record({ type: fc.constant(`${kind}_${item}`), value, parameter }))
    }
  }
  expect(answers).toHaveLength(22)

  const time = fc.integer({ min: Date.UTC(2000, 0, 1), max: now + MINUTE })
  const rest = fc.record({ measureId: id, time }, { requiredKeys: ['measureId'] })
  await fc.assert(
    fc.property(fc.oneof(...answers), rest, (answer, others) => {
      const observation = createObservation({ ...answer, ...others } as Answer, now)
      expect(readObservation(JSON.parse(JSON.stringify(writeObservation(observation))))).toEqual(observation)
    }),
  )
})

describe('refuses to write', () => {
  const valid: Observation = createObservation(clear, now)

  test.each([
    ['id', { id: 0 }],
    ['time', { time: 1.5 }],
    ['recorded', { recorded: Infinity }],
    ['time', { recorded: now - MINUTE - 1 }],
    ['measureId', { measureId: 1 }],
    ['parameter', { parameter: undefined }],
    ['parameter', { type: 'speech_clarity' }],
    ['value', { value: 20 }],
    ['value', { type: 'binary_word', value: 1 }],
    ['type', { type: 'speech' }],
    ['type', { type: 'toString' }],
  ])('a wrong %s: %o', (name, change) => {
    expect(() => writeObservation({ ...valid, ...change } as Observation)).toThrow(ObservationError)
    expect(() => writeObservation({ ...valid, ...change } as Observation)).toThrow(`"${name}"`)
  })
})

test('an error does not repeat the data', () => {
  const json = { ...writeObservation(createObservation(clear, now)), v: 'secret' }
  expect(() => readObservation(json)).toThrow(/^"v": expected one of 10, 50, 90\.$/)
})

test('the type of an observation decides the types of its value and parameter', () => {
  expectTypeOf(createObservation(clear)).toEqualTypeOf<Observation<'speech_clarity_word'>>()
  expectTypeOf<Observation<'speech_clarity_word'>['value']>().toEqualTypeOf<SpeechClarity>()
  expectTypeOf<Observation<'binary'>['value']>().toEqualTypeOf<boolean>()
  expectTypeOf<Observation<'binary'>['parameter']>().toEqualTypeOf<undefined>()

  const observation = readObservation(writeObservation(createObservation(clear)))
  if (observation.type === 'behavior_frequency_sentence') {
    expectTypeOf(observation.value).toEqualTypeOf<BehaviorFrequency>()
    expectTypeOf(observation.parameter).toEqualTypeOf<SentenceId>()
  }

  // @ts-expect-error A word needs its identifier.
  expect(() => createObservation({ type: 'binary_word', measureId, value: true })).toThrow('"parameter"')
  // @ts-expect-error A count has no parameter.
  expect(() => createObservation({ type: 'count', measureId, parameter: word, value: 1 })).toThrow('"parameter"')
  // @ts-expect-error A rating has only its own values.
  expect(() => createObservation({ type: 'completeness', measureId, value: 0 })).toThrow('"value"')
  expectTypeOf<Observation>().toExtend<{ readonly type: MeasureType; readonly time: number }>()
})
