import { expect, expectTypeOf, test } from 'vitest'
import {
  getSentenceId,
  getSentenceMeaningId,
  getWordId,
  getWordMeaningId,
  isElementId,
  type SentenceId,
  type WordId,
} from '../src/index.ts'

test.each([100000000001, 999999999999])('%d can be an identifier', (value) => {
  expect(isElementId(value)).toBe(true)
})

test.each([
  0,
  100000000000,
  1000000000000,
  100000000001.5,
  NaN,
  Infinity,
  '100000000001',
  100000000001n,
  null,
  undefined,
])('%s cannot be an identifier', (value) => {
  expect(isElementId(value)).toBe(false)
})

// The recorded data can't hold this, because JSON can't. The recorder checks that .NET has the same rule.
test('half of a surrogate pair counts as U+FFFD', () => {
  expect(getSentenceMeaningId('a\uD800\uD800')).toBe(getSentenceMeaningId('a\uFFFD\uFFFD'))
})

test('a letter that only becomes ASCII in lower case is not part of a language tag', () => {
  const word = { meaning: 100000000001, word: 'run' }
  expect('\u212A'.toLowerCase()).toBe('k')
  expect(() => getWordId({ ...word, language: '\u212Ao' })).toThrow(RangeError)
})

test('an error does not repeat what the caller gave', () => {
  const secret = 'private\u00E9'
  expect(() => getWordMeaningId({ label: 'run', partOfSpeech: secret })).toThrow(/^(?!.*private)/)
  expect(() => getWordId({ meaning: 100000000001, word: 'run', language: secret })).toThrow(/^(?!.*private)/)
})

test('the compiler tells the kinds apart, and takes a number for any of them', () => {
  const meaning = getWordMeaningId({ label: 'run', partOfSpeech: 'VERB' })
  const word: WordId = getWordId({ meaning, word: 'run', language: 'en-GB' })
  expectTypeOf(word).not.toExtend<SentenceId>()
  expectTypeOf<number>().toExtend<WordId>()
  // @ts-expect-error The meaning of a word isn't that of a sentence.
  expect(getSentenceId({ meaning, sentence: 'Run.', language: 'en-GB' })).toBeTypeOf('number')
})
