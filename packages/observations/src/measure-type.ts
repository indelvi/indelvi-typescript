import { isElementId, type ChecklistItemId, type ElementId, type SentenceId, type WordId } from '@indelvi/elements'
import { readSpeechSound } from './speech-sound.ts'

/** How often a person shows a behavior. A higher number means more often. */
export const BehaviorFrequency = { never: 0, emerging: 10, developing: 50, achieved: 90 } as const
export type BehaviorFrequency = (typeof BehaviorFrequency)[keyof typeof BehaviorFrequency]

/** How clearly a person says something. A higher number means more clearly. */
export const SpeechClarity = { unclear: 10, developing: 50, clear: 90 } as const
export type SpeechClarity = (typeof SpeechClarity)[keyof typeof SpeechClarity]

/** How much of something a person does. A higher number means more. */
export const Completeness = { partial: 10, developing: 50, complete: 90 } as const
export type Completeness = (typeof Completeness)[keyof typeof Completeness]

/** Identifies a measure, which says what an observation's value means. */
export type MeasureId = ElementId<'measure'>

/** Each kind of value that an observation can have. */
export interface ValueTypes {
  readonly binary: boolean
  readonly behavior_frequency: BehaviorFrequency
  /** A whole number from 0 to `Number.MAX_SAFE_INTEGER`. */
  readonly count: number
  /** A number from 0 to just below 1,000,000,000,000. */
  readonly amount: number
  readonly speech_clarity: SpeechClarity
  readonly completeness: Completeness
}

/** Each kind of item that an observation can be about. */
export interface ParameterTypes {
  /** One to eight symbols of the International Phonetic Alphabet, such as `t͡ʃ`. */
  readonly speech_sound: string
  readonly word: WordId
  readonly sentence: SentenceId
  readonly checklist_item: ChecklistItemId
}

/** The kind of an observation's value, and after it the kind of item that the observation is about, if there is one. */
export type MeasureType = keyof ValueTypes | `${Exclude<keyof ValueTypes, 'count' | 'amount'>}_${keyof ParameterTypes}`

/** The type of the value for a measure type. */
export type ValueOf<T extends MeasureType> = {
  readonly [V in keyof ValueTypes]: T extends V | `${V}_${keyof ParameterTypes}` ? ValueTypes[V] : never
}[keyof ValueTypes]

/** The type of the parameter for a measure type, or `undefined` for one that has no parameter. */
export type ParameterOf<T extends MeasureType> = T extends keyof ValueTypes
  ? undefined
  : {
      readonly [P in keyof ParameterTypes]: T extends `${string}_${P}` ? ParameterTypes[P] : never
    }[keyof ParameterTypes]

/** Converts one property to and from JSON. Both functions give `undefined` for something that isn't valid. */
export interface Codec {
  readonly expected: string
  read(json: unknown): unknown
  write(value: unknown): number | string | undefined
}

/** A property whose JSON is its value. */
function same(expected: string, isValid: (value: unknown) => boolean): Codec {
  const check = (value: unknown): number | string | undefined =>
    isValid(value) ? (value as number | string) : undefined
  return { expected, read: check, write: check }
}

export function wholeNumber(min: number, max: number): Codec {
  return same(
    `a whole number from ${min} to ${max}`,
    (value) => Number.isInteger(value) && (value as number) >= min && (value as number) <= max,
  )
}

export function elementId(kind: string): Codec {
  return same(`the identifier of a ${kind}`, isElementId)
}

function rating(scale: Readonly<Record<string, number>>): Codec {
  const codes = Object.values(scale)
  return same(`one of ${codes.join(', ')}`, (value) => codes.includes(value as number))
}

const binary: Codec = {
  expected: 'true or false, which JSON has as "1" or "0"',
  read: (json) => (json === '1' ? true : json === '0' ? false : undefined),
  write: (value) => (value === true ? '1' : value === false ? '0' : undefined),
}
const behaviorFrequency = rating(BehaviorFrequency)
const count = wholeNumber(0, Number.MAX_SAFE_INTEGER)
const amount = same(
  'a number from 0 to below 1000000000000',
  (value) => typeof value === 'number' && value >= 0 && value < 1e12,
)
const speechClarity = rating(SpeechClarity)
const completeness = rating(Completeness)

const speechSound: Codec = {
  expected: 'a speech sound of 1 to 8 symbols of the International Phonetic Alphabet',
  read: readSpeechSound,
  write: readSpeechSound,
}
const word = elementId('word')
const sentence = elementId('sentence')
const checklistItem = elementId('checklist item')

export interface Shape {
  /** The number that stands for the measure type in JSON. */
  readonly number: number
  readonly value: Codec
  readonly parameter?: Codec
}

export const SHAPES: { readonly [T in MeasureType]: Shape } = {
  binary: { number: 101, value: binary },
  binary_speech_sound: { number: 111, value: binary, parameter: speechSound },
  binary_word: { number: 112, value: binary, parameter: word },
  binary_sentence: { number: 113, value: binary, parameter: sentence },
  binary_checklist_item: { number: 114, value: binary, parameter: checklistItem },
  behavior_frequency: { number: 1001, value: behaviorFrequency },
  behavior_frequency_speech_sound: { number: 1011, value: behaviorFrequency, parameter: speechSound },
  behavior_frequency_word: { number: 1012, value: behaviorFrequency, parameter: word },
  behavior_frequency_sentence: { number: 1013, value: behaviorFrequency, parameter: sentence },
  behavior_frequency_checklist_item: { number: 1014, value: behaviorFrequency, parameter: checklistItem },
  count: { number: 2001, value: count },
  amount: { number: 2010, value: amount },
  speech_clarity: { number: 3001, value: speechClarity },
  speech_clarity_speech_sound: { number: 3011, value: speechClarity, parameter: speechSound },
  speech_clarity_word: { number: 3012, value: speechClarity, parameter: word },
  speech_clarity_sentence: { number: 3013, value: speechClarity, parameter: sentence },
  speech_clarity_checklist_item: { number: 3014, value: speechClarity, parameter: checklistItem },
  completeness: { number: 4001, value: completeness },
  completeness_speech_sound: { number: 4011, value: completeness, parameter: speechSound },
  completeness_word: { number: 4012, value: completeness, parameter: word },
  completeness_sentence: { number: 4013, value: completeness, parameter: sentence },
  completeness_checklist_item: { number: 4014, value: completeness, parameter: checklistItem },
}
