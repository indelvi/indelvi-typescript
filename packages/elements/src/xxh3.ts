// XXH3 with 64 bits, as its specification describes it: https://github.com/Cyan4973/xxHash/blob/dev/doc/xxhash_spec.md
// The names below are those of the specification.
const SECRET = new DataView(
  Uint8Array.from(
    (
      'b8fe6c3923a44bbe7c01812cf721ad1cded46de9839097db7240a4a4b7b3671fcb79e64eccc0e578825ad07dccff7221b8084674f743248e' +
      'e03590e6813a264c3c2852bb91c300cb88d0658b1b532ea371644897a20df94e3819ef46a9deacd8a8fa763fe39c343ff9dcbbc7c70b4f1d' +
      '8a51e04bcdb45931c89f7ec9d9787364eac5ac8334d3ebc3c581a0fffa1363eb170ddd51b7f0da49d316552629d4689e2b16be587d47a1fc' +
      '8ff8b8d17ad031ce45cb3a8f95160428afd7fbcabb4b407e'
    ).match(/../g) ?? [],
    (byte) => Number.parseInt(byte, 16),
  ).buffer,
)
const SECRET_LENGTH = SECRET.byteLength

const PRIME32_1 = 0x9e3779b1n
const PRIME32_2 = 0x85ebca77n
const PRIME32_3 = 0xc2b2ae3dn
const PRIME64_1 = 0x9e3779b185ebca87n
const PRIME64_2 = 0xc2b2ae3d27d4eb4fn
const PRIME64_3 = 0x165667b19e3779f9n
const PRIME64_4 = 0x85ebca77c2b2ae63n
const PRIME64_5 = 0x27d4eb2f165667c5n
const PRIME_MX1 = 0x165667919e3779f9n
const PRIME_MX2 = 0x9fb21c651e98df25n

const INITIAL_LANES = [PRIME32_3, PRIME64_1, PRIME64_2, PRIME64_3, PRIME64_4, PRIME32_2, PRIME64_5, PRIME32_1]

const STRIPE = 64
const STRIPES_IN_BLOCK = (SECRET_LENGTH - STRIPE) / 8
const BLOCK = STRIPE * STRIPES_IN_BLOCK

const low64 = (value: bigint): bigint => BigInt.asUintN(64, value)
const low32 = (value: bigint): bigint => BigInt.asUintN(32, value)
const secret64 = (offset: number): bigint => SECRET.getBigUint64(offset, true)

/** Gets the 64-bit hash of the bytes, with no seed. */
export function hash(bytes: Uint8Array): bigint {
  const input = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  if (input.byteLength <= 16) return hashUpTo16(input)
  if (input.byteLength <= 240) return hashUpTo240(input)
  return hashLong(input)
}

function hashUpTo16(input: DataView): bigint {
  const length = input.byteLength
  if (length === 0) return avalancheXxh64(secret64(56) ^ secret64(64))
  if (length <= 3) {
    const first = input.getUint8(0)
    const middle = input.getUint8(length >> 1)
    const last = input.getUint8(length - 1)
    const combined = (first << 16) | (middle << 24) | last | (length << 8)
    return avalancheXxh64(BigInt((combined ^ SECRET.getUint32(0, true) ^ SECRET.getUint32(4, true)) >>> 0))
  }
  if (length <= 8) {
    const first = BigInt(input.getUint32(0, true))
    const last = BigInt(input.getUint32(length - 4, true))
    let value = (last | (first << 32n)) ^ secret64(8) ^ secret64(16)
    value ^= rotateLeft(value, 49n) ^ rotateLeft(value, 24n)
    value = low64(value * PRIME_MX2)
    value ^= (value >> 35n) + BigInt(length)
    value = low64(value * PRIME_MX2)
    return value ^ (value >> 28n)
  }
  const low = input.getBigUint64(0, true) ^ secret64(24) ^ secret64(32)
  const high = input.getBigUint64(length - 8, true) ^ secret64(40) ^ secret64(48)
  return avalanche(BigInt(length) + swapBytes(low) + high + foldedMultiply(low, high))
}

function hashUpTo240(input: DataView): bigint {
  const length = input.byteLength
  const mix = (at: number, secret: number): bigint =>
    foldedMultiply(
      input.getBigUint64(at, true) ^ secret64(secret),
      input.getBigUint64(at + 8, true) ^ secret64(secret + 8),
    )

  let sum = BigInt(length) * PRIME64_1
  if (length <= 128) {
    for (let i = 0; i <= (length - 1) >> 5; i++) {
      sum += mix(16 * i, 32 * i) + mix(length - 16 * (i + 1), 32 * i + 16)
    }
    return avalanche(sum)
  }
  for (let i = 0; i < 8; i++) sum += mix(16 * i, 16 * i)
  sum = avalanche(sum)
  for (let i = 8; i < length >> 4; i++) sum += mix(16 * i, 16 * (i - 8) + 3)
  return avalanche(sum + mix(length - 16, 136 - 17))
}

function hashLong(input: DataView): bigint {
  const length = input.byteLength
  // A DataView keeps the low 64 bits of what it is given, as each lane needs.
  const lanes = new DataView(new ArrayBuffer(STRIPE))
  const getLane = (i: number): bigint => lanes.getBigUint64(8 * i, true)
  const setLane = (i: number, value: bigint): void => {
    lanes.setBigUint64(8 * i, value, true)
  }
  for (const [i, lane] of INITIAL_LANES.entries()) setLane(i, lane)

  function accumulate(at: number, secret: number): void {
    for (let i = 0; i < 8; i++) {
      const data = input.getBigUint64(at + 8 * i, true)
      const mixed = data ^ secret64(secret + 8 * i)
      setLane(i ^ 1, getLane(i ^ 1) + data)
      setLane(i, getLane(i) + low32(mixed) * (mixed >> 32n))
    }
  }

  const blocks = Math.floor((length - 1) / BLOCK)
  for (let block = 0; block < blocks; block++) {
    for (let i = 0; i < STRIPES_IN_BLOCK; i++) accumulate(BLOCK * block + STRIPE * i, 8 * i)
    for (let i = 0; i < 8; i++) {
      const lane = getLane(i)
      setLane(i, (lane ^ (lane >> 47n) ^ secret64(SECRET_LENGTH - STRIPE + 8 * i)) * PRIME32_1)
    }
  }
  const stripes = Math.floor((length - 1 - BLOCK * blocks) / STRIPE)
  for (let i = 0; i < stripes; i++) accumulate(BLOCK * blocks + STRIPE * i, 8 * i)
  accumulate(length - STRIPE, SECRET_LENGTH - STRIPE - 7)

  let sum = BigInt(length) * PRIME64_1
  for (let i = 0; i < 8; i += 2) {
    sum += foldedMultiply(getLane(i) ^ secret64(11 + 8 * i), getLane(i + 1) ^ secret64(19 + 8 * i))
  }
  return avalanche(sum)
}

function foldedMultiply(left: bigint, right: bigint): bigint {
  const product = left * right
  return low64(product) ^ (product >> 64n)
}

function avalanche(sum: bigint): bigint {
  let value = low64(sum)
  value ^= value >> 37n
  value = low64(value * PRIME_MX1)
  return value ^ (value >> 32n)
}

function avalancheXxh64(start: bigint): bigint {
  let value = start ^ (start >> 33n)
  value = low64(value * PRIME64_2)
  value ^= value >> 29n
  value = low64(value * PRIME64_3)
  return value ^ (value >> 32n)
}

function rotateLeft(value: bigint, bits: bigint): bigint {
  return low64(value << bits) | (value >> (64n - bits))
}

function swapBytes(value: bigint): bigint {
  const view = new DataView(new ArrayBuffer(8))
  view.setBigUint64(0, value, true)
  return view.getBigUint64(0, false)
}
