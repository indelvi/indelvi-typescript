// Many of these look like another character, so all but ASCII are escaped. They are adapted from The Unicode Cookbook for
// Linguists. See THIRD-PARTY-NOTICES.txt.
const SYMBOLS =
  // Consonants
  'b\u0299\u0253c\u00e7\u0255d\u00f0\u0256\u0257f\u0261\u0262\u0260\u029b\u0263h\u0127\u029c\u0266' +
  '\u0267\u0265j\u029d\u025f\u0284kl\u029f\u026c\u026d\u026e\u028em\u0271n\u0274\u0272\u0273\u014bp' +
  '\u0278qr\u0280\u0279\u027a\u027b\u027d\u027e\u0281s\u0282\u0283t\u0288\u0270v\u028b\u2c71w\u028dxz' +
  '\u0290\u0291\u0292\u0294\u0295\u02a1\u02a2\u01c0\u01c1\u01c2\u01c3\u0298\u03b2\u03b8\u03c7' +
  // Vowels
  'a\u00e6\u0250\u0251\u0252e\u0259\u025b\u0258\u025c\u025e\u0264i\u026a\u0268o\u00f8\u0153\u0276\u0254' +
  '\u0275u\u0289\u026f\u028a\u028cy\u028f' +
  // Marks that change a sound
  '\u0334\u033c\u032a\u033b\u033a\u031f\u0320\u031d\u031e\u0318\u0319\u031c\u0339\u032c\u0325\u0330' +
  '\u0324\u0329\u032f\u0303\u0308\u033d\u031a\u02de\u02e1\u207f\u02b7\u02b2\u02e0\u02e4\u02b0' +
  // Stress, length, tone and breaks
  '\u0306\u02d0\u02d1\u02c8\u02cc\u02e5\u02e6\u02e7\u02e8\u02e9\ua71b\ua71c\u2191\u2193\u2197\u2198.|' +
  '\u2016\u203f' +
  // The ejective mark, the tie bar and the word break
  '\u02bc\u0361 '

const MAX_SYMBOLS = 8

/**
 * Reads a speech sound, which is one to eight symbols of the International Phonetic Alphabet. Gives `undefined` for
 * anything else.
 *
 * A letter and its accent can be one character. This splits them, so U+00E3 becomes the letter a and a tilde.
 */
export function readSpeechSound(value: unknown): string | undefined {
  // At most two characters make a symbol, so longer text is never a sound.
  if (typeof value !== 'string' || value.length > 2 * MAX_SYMBOLS) return undefined
  return [value, splitAccents(value)].find(isSound)
}

function isSound(text: string): boolean {
  return (
    text.length >= 1 && text.length <= MAX_SYMBOLS && Array.from(text).every((character) => SYMBOLS.includes(character))
  )
}

/** Splits each letter from its accents, but keeps a c and its cedilla together, because that is one symbol. */
function splitAccents(text: string): string {
  // Of the marks in the alphabet, only a tilde through the letter comes before a cedilla.
  return text.normalize('NFD').replaceAll(/c(\u0334*)\u0327/g, '\u00e7$1')
}
