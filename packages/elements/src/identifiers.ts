import { formatLanguageTag } from './language-tag.ts'
import { MAX, MIN, scale } from './scale.ts'
import { hash } from './xxh3.ts'

/**
 * An identifier: a whole number from 100000000001 to 999999999999.
 *
 * `Kind` keeps the types apart, so the compiler refuses the identifier of a sentence where that of a word belongs. A
 * plain `number`, such as one from JSON, fits every kind.
 */
export type ElementId<Kind extends string = string> = number & { readonly __kind?: Kind }

/** Identifies one meaning of a word. */
export type WordMeaningId = ElementId<'word meaning'>

/** Identifies a word in one language with one meaning. */
export type WordId = ElementId<'word'>

/** Identifies one meaning of a sentence. */
export type SentenceMeaningId = ElementId<'sentence meaning'>

/** Identifies a sentence in one language with one meaning. */
export type SentenceId = ElementId<'sentence'>

/** Identifies an item on a checklist. */
export type ChecklistItemId = ElementId<'checklist item'>

/** Whether a value is a number that an identifier can have. The number doesn't show what kind of item it identifies. */
export function isElementId(value: unknown): value is number {
  return Number.isInteger(value) && (value as number) >= MIN && (value as number) <= MAX
}

/**
 * Derives the identifier of one meaning of a word.
 *
 * @param meaning - `label` tells the meanings of a word apart, `partOfSpeech` is a universal tag such as `VERB`, and
 * `treebankTag` is a tag such as `VB`. The case of each one counts.
 * @throws RangeError if the label is blank, or a tag has a character that isn't ASCII.
 */
export function getWordMeaningId(meaning: {
  readonly label: string
  readonly partOfSpeech: string
  readonly treebankTag?: string | undefined
}): WordMeaningId {
  const { label, partOfSpeech, treebankTag = '' } = meaning
  requireText(label, 'label')
  const tags = partOfSpeech + treebankTag
  if (encode(tags).length !== tags.length) throw new RangeError('Expected ASCII characters alone in each tag.')
  return derive(encode(label + tags))
}

/**
 * Derives the identifier of a word from its meaning, its exact characters and its language.
 *
 * @param word - `language` is a language tag, such as `en-GB`. Its case doesn't count.
 * @throws RangeError if the word is blank, or if the meaning or language isn't valid.
 */
export function getWordId(word: {
  readonly meaning: WordMeaningId
  readonly word: string
  readonly language: string
}): WordId {
  requireText(word.word, 'word')
  requireId(word.meaning)
  const text = encode(word.word + requireLanguage(word.language))
  const bytes = new Uint8Array(8 + text.length)
  new DataView(bytes.buffer).setBigUint64(0, BigInt(word.meaning), true)
  bytes.set(text, 8)
  return derive(bytes)
}

/**
 * Derives the identifier of one meaning of a sentence from its definition.
 *
 * @throws RangeError if the definition is blank.
 */
export function getSentenceMeaningId(definition: string): SentenceMeaningId {
  requireText(definition, 'definition')
  return derive(encode(definition))
}

/**
 * Derives the identifier of a sentence from its meaning, its exact characters and its language.
 *
 * @param sentence - `language` is a language tag, such as `en-GB`. Its case doesn't count.
 * @throws RangeError if the sentence is blank, or if the meaning or language isn't valid.
 */
export function getSentenceId(sentence: {
  readonly meaning: SentenceMeaningId
  readonly sentence: string
  readonly language: string
}): SentenceId {
  requireText(sentence.sentence, 'sentence')
  requireId(sentence.meaning)
  return derive(encode(`${sentence.meaning}${requireLanguage(sentence.language)}${sentence.sentence}`))
}

/**
 * Derives the identifier of a checklist item from the reference that the checklist gives it.
 *
 * @throws RangeError if the reference is blank.
 */
export function getChecklistItemId(reference: string): ChecklistItemId {
  requireText(reference, 'reference')
  return derive(encode(reference))
}

// What .NET counts as white space, which has U+0085 and not U+FEFF. JavaScript's \s is the other way round.
const BLANK = /^[\t-\r \u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]*$/

function requireText(text: string, name: string): void {
  if (BLANK.test(text)) throw new RangeError(`Expected a ${name} that isn't blank.`)
}

function requireId(meaning: number): void {
  if (!isElementId(meaning)) throw new RangeError('Expected the identifier of a meaning.')
}

function requireLanguage(tag: string): string {
  const formatted = formatLanguageTag(tag)
  if (formatted === undefined) throw new RangeError('Expected a language tag, such as en-GB.')
  return formatted
}

// Every browser, Node.js and worker has this, but the language's own types don't.
declare const TextEncoder: new () => { encode(text: string): Uint8Array }

function encode(text: string): Uint8Array {
  return new TextEncoder().encode(text)
}

function derive(bytes: Uint8Array): number {
  return scale(hash(bytes))
}
