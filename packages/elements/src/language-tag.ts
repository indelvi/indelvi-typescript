// The grammar of RFC 5646, section 2.1: a language, then a script, a region, variants, extensions and private use.
const TAG =
  /^(?:[a-z]{2,3}(?:-[a-z]{3}){0,3}|[a-z]{4,8})(?:-[a-z]{4})?(?:-(?:[a-z]{2}|\d{3}))?((?:-(?:[a-z\d]{5,8}|\d[a-z\d]{3}))*)((?:-[a-wyz\d](?:-[a-z\d]{2,8})+)*)(?:-x(?:-[a-z\d]{1,8})+)?$/i
const PRIVATE_USE = /^x(?:-[a-z\d]{1,8})+$/i

// Tags from before the grammar, which it doesn't cover.
const IRREGULAR =
  /^(?:en-GB-oed|i-(?:ami|bnn|default|enochian|hak|klingon|lux|mingo|navajo|pwn|tao|tay|tsu)|sgn-(?:BE-FR|BE-NL|CH-DE))$/i

const MAX_LENGTH = 35

/**
 * Writes a language tag in its standard form, such as `en-GB` for `EN-gb`.
 *
 * @returns `undefined` if the text isn't a language tag, or if it's longer than .NET accepts.
 */
export function formatLanguageTag(tag: string): string | undefined {
  if (tag.length > MAX_LENGTH || !isLanguageTag(tag)) return undefined
  const subtags = tag.toLowerCase().split('-')
  const singleton = subtags.findIndex((subtag) => subtag.length === 1)
  return subtags
    .map((subtag, i) => {
      if (i === 0 || (singleton !== -1 && i > singleton)) return subtag
      if (subtag.length === 2) return subtag.toUpperCase()
      return subtag.length === 4 ? subtag.charAt(0).toUpperCase() + subtag.slice(1) : subtag
    })
    .join('-')
}

function isLanguageTag(tag: string): boolean {
  const match = TAG.exec(tag)
  if (!match) return PRIVATE_USE.test(tag) || IRREGULAR.test(tag)
  const [, variants = '', extensions = ''] = match
  const singletons = extensions.split('-').filter((subtag) => subtag.length === 1)
  return isDistinct(variants.split('-')) && isDistinct(singletons)
}

function isDistinct(subtags: readonly string[]): boolean {
  return new Set(subtags.map((subtag) => subtag.toLowerCase())).size === subtags.length
}
