/** UUID and cryptographically secure random string helpers. */

export class UuidError extends Error {
  constructor(code) {
    super(code)
    this.name = 'UuidError'
    this.code = code
  }
}

const UPPER = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
const LOWER = 'abcdefghijklmnopqrstuvwxyz'
const DIGITS = '0123456789'
const SYMBOLS = '!@#$%^&*()-_=+[]{};:,.?/'

function cryptoSource() {
  const source = globalThis.crypto
  if (!source || typeof source.getRandomValues !== 'function') throw new UuidError('noCrypto')
  return source
}

export function randomBytes(length) {
  const source = cryptoSource()
  const bytes = new Uint8Array(length)
  try {
    source.getRandomValues(bytes)
  } catch {
    throw new UuidError('noCrypto')
  }
  return bytes
}

function formatUuid(bytes) {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

/** Generate a version 4 (random) UUID. */
export function uuidv4() {
  const source = globalThis.crypto
  if (source && typeof source.randomUUID === 'function') {
    try {
      return source.randomUUID()
    } catch {
      // Fall through to getRandomValues when randomUUID is unavailable in context.
    }
  }
  const bytes = randomBytes(16)
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuid(bytes)
}

/** Generate a version 7 (Unix-epoch ordered) UUID from 48 timestamp bits and 74 random bits. */
export function uuidv7(now = Date.now()) {
  const bytes = randomBytes(16)
  const timestamp = BigInt(Math.max(0, Math.trunc(Number(now) || 0))) & 0xffffffffffffn
  for (let index = 0; index < 6; index += 1) {
    bytes[index] = Number((timestamp >> BigInt(8 * (5 - index))) & 0xffn)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x70
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  return formatUuid(bytes)
}

/** The alphabet selected by a random-string option set. */
export function randomAlphabet({
  uppercase = true, lowercase = true, digits = true, symbols = false,
} = {}) {
  return `${uppercase ? UPPER : ''}${lowercase ? LOWER : ''}${digits ? DIGITS : ''}${symbols ? SYMBOLS : ''}`
}

/** Generate a random string with an unbiased mapping from secure 32-bit samples. */
export function randomString(length, options = {}) {
  const size = Number(length)
  if (!Number.isInteger(size) || size < 1 || size > 4096) throw new UuidError('invalidLength')
  const alphabet = randomAlphabet(options)
  if (alphabet === '') throw new UuidError('noCharset')
  const source = cryptoSource()
  const limit = Math.floor(0x100000000 / alphabet.length) * alphabet.length
  const buffer = new Uint32Array(Math.max(16, Math.ceil(size * 1.5)))
  let result = ''
  try {
    while (result.length < size) {
      source.getRandomValues(buffer)
      for (let index = 0; index < buffer.length && result.length < size; index += 1) {
        if (buffer[index] < limit) result += alphabet[buffer[index] % alphabet.length]
      }
    }
  } catch {
    throw new UuidError('noCrypto')
  }
  return result
}
