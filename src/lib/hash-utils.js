/** Web Crypto digest helpers. */

export const HASH_ALGORITHMS = ['SHA-1', 'SHA-256', 'SHA-384', 'SHA-512']

export class HashError extends Error {
  constructor(code) {
    super(code)
    this.name = 'HashError'
    this.code = code
  }
}

const ALGORITHM_NAMES = {
  SHA1: 'SHA-1',
  SHA256: 'SHA-256',
  SHA384: 'SHA-384',
  SHA512: 'SHA-512',
}

function algorithmName(algorithm) {
  const name = ALGORITHM_NAMES[String(algorithm).replace(/-/g, '').toUpperCase()]
  if (!name) throw new HashError('unsupportedAlgorithm')
  return name
}

/** Compute the lowercase hexadecimal digest of a UTF-8 string. */
export async function digestHex(algorithm, text) {
  const name = algorithmName(algorithm)
  const subtle = globalThis.crypto?.subtle
  if (!subtle) throw new HashError('noWebCrypto')
  const data = new TextEncoder().encode(String(text))
  let buffer
  try {
    buffer = await subtle.digest(name, data)
  } catch {
    throw new HashError('digestFailed')
  }
  return Array.from(new Uint8Array(buffer), (byte) => byte.toString(16).padStart(2, '0')).join('')
}
