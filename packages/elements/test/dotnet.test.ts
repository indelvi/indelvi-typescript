// Checks that this package derives the identifiers that .NET does, for text that the shared cases leave out.
import { describe, expect, test } from 'vitest'
import data from '../../../test-data/recorded/elements.json' with { type: 'json' }
import {
  getChecklistItemId,
  getSentenceId,
  getSentenceMeaningId,
  getWordId,
  getWordMeaningId,
  isElementId,
} from '../src/index.ts'
import { MAX, MIN, scale } from '../src/scale.ts'

// .NET refuses the input where the data has no identifier.
function derive(getId: () => number): number | null {
  try {
    return getId()
  } catch (error) {
    if (error instanceof RangeError) return null
    throw error
  }
}

describe('derives the identifier of', () => {
  test.each(data.wordMeanings)('the meaning $label $partOfSpeech $treebankTag', ({ id, treebankTag, ...meaning }) => {
    expect(derive(() => getWordMeaningId({ ...meaning, treebankTag: treebankTag ?? undefined }))).toBe(id)
  })

  test.each(data.words)('the word "$word" in "$language" with the meaning $meaning', ({ id, ...word }) => {
    expect(derive(() => getWordId(word))).toBe(id)
  })

  test.each(data.sentenceMeanings)('the definition "$definition"', ({ id, definition }) => {
    expect(derive(() => getSentenceMeaningId(definition))).toBe(id)
  })

  test.each(data.sentences)('the sentence "$sentence" in "$language"', ({ id, ...sentence }) => {
    expect(derive(() => getSentenceId(sentence))).toBe(id)
  })

  test('references of every length', () => {
    const ids = data.checklistItems.map(({ reference }) => derive(() => getChecklistItemId(reference)))
    expect(ids).toEqual(data.checklistItems.map(({ id }) => id))
    expect(ids.filter((id) => id !== null).every(isElementId)).toBe(true)
  })

  test('a word in every kind of language tag', () => {
    const ids = data.languages.map(({ language }) => [
      language,
      derive(() => getWordId({ meaning: 100000000001, word: 'run', language })),
    ])
    expect(ids).toEqual(data.languages.map(({ language, id }) => [language, id]))
  })
})

test('rounds as .NET does when it scales a hash, because exact arithmetic gives other identifiers', () => {
  expect(data.hashes.map(({ hash }) => scale(BigInt(hash)))).toEqual(data.hashes.map(({ id }) => id))

  const exact = data.hashes.map(({ hash }) => MIN + Number((BigInt(hash) * BigInt(MAX - MIN)) / (2n ** 64n - 1n)))
  expect(exact.filter((id, i) => id !== data.hashes[i]?.id)).toHaveLength(8)
})
