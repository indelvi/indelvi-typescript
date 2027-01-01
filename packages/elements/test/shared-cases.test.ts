// Checks the identifiers that the libraries in every language share. A wrong one would break data that apps store.
import { describe, expect, test } from 'vitest'
import cases from '../../../test-data/indelvi-dotnet/identifiers.json' with { type: 'json' }
import { getChecklistItemId, getSentenceId, getSentenceMeaningId, getWordId, getWordMeaningId } from '../src/index.ts'

interface Expected {
  readonly id?: number
  readonly rejected?: boolean
}

function check({ id, rejected }: Expected, getId: () => number): void {
  expect(rejected === true).toBe(id === undefined)
  if (id === undefined) expect(getId).toThrow(RangeError)
  else expect(getId()).toBe(id)
}

describe('derives the identifier of', () => {
  test.each(cases.wordMeanings)('a word meaning: $name', (c) => {
    check(c, () => getWordMeaningId(c))
  })

  test.each(cases.words)('a word: $name', (c) => {
    check(c, () => getWordId(c))
  })

  test.each(cases.sentenceMeanings)('a sentence meaning: $name', (c) => {
    check(c, () => getSentenceMeaningId(c.definition))
  })

  test.each(cases.sentences)('a sentence: $name', (c) => {
    check(c, () => getSentenceId(c))
  })

  test.each(cases.checklistItems)('a checklist item: $name', (c) => {
    check(c, () => getChecklistItemId(c.reference))
  })
})
