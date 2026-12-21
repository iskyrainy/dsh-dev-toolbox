import test from 'node:test'
import assert from 'node:assert/strict'
import {
  decodeBase64, decodeUrl, encodeBase64, encodeUrl, transformCodec,
} from '../src/lib/codec-utils.js'

test('Base64 round-trips ASCII, Unicode, emoji, and empty text', () => {
  for (const value of ['', 'hello', '开发工具箱', '🚀 emoji 🎉', 'line 1\nline 2']) {
    assert.equal(decodeBase64(encodeBase64(value)), value)
  }
})

test('URL-safe Base64 omits padding and non-URL characters, and decodes back', () => {
  const encoded = encodeBase64('?>?>>>', true)
  assert.match(encoded, /^[A-Za-z0-9_-]+$/)
  assert.equal(decodeBase64(encoded), '?>?>>>')
  assert.equal(decodeBase64(encodeBase64('hello', true)), 'hello')
})

test('decodeBase64 rejects malformed data and malformed UTF-8', () => {
  assert.throws(() => decodeBase64('***'), (error) => error.code === 'invalidBase64')
  assert.throws(() => decodeBase64('A'), (error) => error.code === 'invalidBase64')
  assert.throws(() => decodeBase64('/w=='), (error) => error.code === 'invalidUtf8')
})

test('URL encoding distinguishes components from full URLs', () => {
  const raw = 'a b/c?d=1&e=开发'
  assert.equal(encodeUrl(raw), encodeURIComponent(raw))
  assert.equal(encodeUrl(raw, true), encodeURI(raw))
  assert.equal(decodeUrl(encodeUrl(raw)), raw)
  assert.equal(decodeUrl(encodeUrl(raw, true), true), raw)
})

test('decodeUrl rejects invalid escapes', () => {
  assert.throws(() => decodeUrl('%E0%A4%A'), (error) => error.code === 'invalidUrl')
  assert.throws(() => decodeUrl('%ZZ'), (error) => error.code === 'invalidUrl')
})

test('transformCodec reports both success and error codes', () => {
  assert.deepEqual(
    transformCodec({ mode: 'base64', direction: 'encode', input: 'hi' }),
    { ok: true, output: 'aGk=' },
  )
  assert.deepEqual(
    transformCodec({ mode: 'url', direction: 'encode', wholeUrl: false, input: 'a b' }),
    { ok: true, output: 'a%20b' },
  )
  assert.equal(
    transformCodec({ mode: 'base64', direction: 'decode', input: '***' }).code,
    'invalidBase64',
  )
  assert.equal(
    transformCodec({ mode: 'url', direction: 'decode', input: '%ZZ' }).code,
    'invalidUrl',
  )
})
