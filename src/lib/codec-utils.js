/** Base64 and URL codec helpers. */

export class CodecError extends Error {
  constructor(code) {
    super(code)
    this.name = 'CodecError'
    this.code = code
  }
}

function bytesToBinary(bytes) {
  let binary = ''
  const chunk = 0x8000
  for (let index = 0; index < bytes.length; index += chunk) {
    binary += String.fromCharCode(...bytes.subarray(index, index + chunk))
  }
  return binary
}

/** Encode text to standard Base64, or Base64URL without padding. */
export function encodeBase64(text, urlSafe = false) {
  const bytes = new TextEncoder().encode(String(text))
  const encoded = btoa(bytesToBinary(bytes))
  return urlSafe ? encoded.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '') : encoded
}

/** Decode Base64 or Base64URL text to UTF-8, rejecting malformed input. */
export function decodeBase64(text) {
  const compact = String(text).replace(/\s+/g, '')
  if (compact === '') return ''
  if (!/^[A-Za-z0-9+/_-]*={0,2}$/.test(compact)) throw new CodecError('invalidBase64')
  const normalized = compact.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/g, '')
  if (normalized.length % 4 === 1) throw new CodecError('invalidBase64')
  const padded = normalized + '='.repeat((4 - (normalized.length % 4)) % 4)
  let binary
  try {
    binary = atob(padded)
  } catch {
    throw new CodecError('invalidBase64')
  }
  const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0))
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
  } catch {
    throw new CodecError('invalidUtf8')
  }
}

/** Encode a URL component, or a full URL when wholeUrl keeps its structure. */
export function encodeUrl(text, wholeUrl = false) {
  return wholeUrl ? encodeURI(String(text)) : encodeURIComponent(String(text))
}

/** Decode a URL component, or a full URL when wholeUrl keeps its structure. */
export function decodeUrl(text, wholeUrl = false) {
  try {
    return wholeUrl ? decodeURI(String(text)) : decodeURIComponent(String(text))
  } catch {
    throw new CodecError('invalidUrl')
  }
}

/**
 * Apply the selected codec, returning a code instead of throwing to the view.
 * @returns {{ok: true, output: string} | {ok: false, code: string}}
 */
export function transformCodec({ mode, direction, urlSafe = false, wholeUrl = false, input }) {
  try {
    if (mode === 'base64') {
      const output = direction === 'encode'
        ? encodeBase64(input, urlSafe)
        : decodeBase64(input)
      return { ok: true, output }
    }
    const output = direction === 'encode'
      ? encodeUrl(input, wholeUrl)
      : decodeUrl(input, wholeUrl)
    return { ok: true, output }
  } catch (error) {
    return { ok: false, code: error instanceof CodecError ? error.code : 'invalidInput' }
  }
}
