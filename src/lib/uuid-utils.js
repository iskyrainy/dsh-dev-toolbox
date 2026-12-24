/** UUID format, database binary, and cryptographically secure random string helpers. */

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
const UUID_DASHED = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const UUID_COMPACT = /^[0-9a-f]{32}$/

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

function dashedUuid(hex) {
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`
}

function formatUuid(bytes) {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  return dashedUuid(hex)
}

function normalizeUuidHex(value) {
  if (typeof value !== 'string') throw new UuidError('invalidUuid')
  let text = value.trim()
  if (text.startsWith('{') && text.endsWith('}')) text = text.slice(1, -1).trim()
  text = text.toLowerCase()
  if (UUID_DASHED.test(text)) return text.replaceAll('-', '')
  if (UUID_COMPACT.test(text)) return text
  throw new UuidError('invalidUuid')
}

function normalizeBinaryHex(value) {
  if (typeof value !== 'string') throw new UuidError('invalidBinary')
  let text = value.trim()
  if (text.startsWith('{') && text.endsWith('}')) text = text.slice(1, -1).trim()
  const sqlLiteral = /^x'(.*)'$/i.exec(text)
  if (sqlLiteral) text = sqlLiteral[1].trim()
  else if (text.startsWith('\\x') || text.startsWith('\\X')) text = text.slice(2)
  // Accept a single prefix as well as byte-prefixed hex such as `0x55,0x0e,...`.
  text = text.replace(/0x/gi, '')
  if (/[^0-9a-f\s:,\-_]/i.test(text)) throw new UuidError('invalidBinary')
  const hex = text.replace(/[\s:,\-_]+/g, '').toLowerCase()
  if (!UUID_COMPACT.test(hex)) throw new UuidError('invalidBinary')
  return hex
}

/** Return a canonical lowercase 8-4-4-4-12 UUID from dashed or compact text. */
export function uuidToDashed(value) {
  return dashedUuid(normalizeUuidHex(value))
}

/** Return the 32 lowercase hex digits of a dashed or compact UUID. */
export function uuidToCompact(value) {
  return normalizeUuidHex(value)
}

/** Format a UUID as a 16-byte database hex literal in UUID byte order (big-endian). */
export function uuidToDatabaseBinary(value) {
  return `0x${normalizeUuidHex(value)}`
}

/** Convert a 16-byte database binary hex value to a canonical lowercase UUID. */
export function databaseBinaryToUuid(value) {
  return dashedUuid(normalizeBinaryHex(value))
}

/** Accept a UUID or a database binary literal and return the UUID and binary forms. */
export function convertUuidBinary(value) {
  let hex
  try {
    hex = normalizeUuidHex(value)
  } catch (error) {
    if (!(error instanceof UuidError) || error.code !== 'invalidUuid') throw error
    hex = normalizeBinaryHex(value)
  }
  return {
    uuid: dashedUuid(hex),
    compact: hex,
    binary: `0x${hex}`,
  }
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
