/** The lowest number that an identifier can have. */
export const MIN = 100_000_000_001
/** The highest number that an identifier can have. */
export const MAX = 999_999_999_999

const MAX_HASH = 2n ** 64n - 1n
const MAX_DECIMAL = 2n ** 96n - 1n
const PLACES = 28n

/**
 * Scales a hash to the range of identifiers.
 *
 * .NET does this with its decimal type, which holds 28 digits. Exact arithmetic would change some identifiers, so this
 * rounds where that type does: after the division, and again after the multiplication.
 */
export function scale(hash: bigint): number {
  const product = divide(hash * 10n ** PLACES, MAX_HASH) * BigInt(MAX - MIN)
  let dropped = 0n
  while (divide(product, 10n ** dropped) > MAX_DECIMAL) dropped++
  return MIN + Number(divide(product, 10n ** dropped) / 10n ** (PLACES - dropped))
}

/** Divides, and rounds a half to the even neighbor. */
function divide(dividend: bigint, divisor: bigint): bigint {
  const quotient = dividend / divisor
  const twice = (dividend % divisor) * 2n
  return twice > divisor || (twice === divisor && quotient % 2n === 1n) ? quotient + 1n : quotient
}
