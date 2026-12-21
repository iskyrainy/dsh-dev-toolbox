import test from 'node:test'
import assert from 'node:assert/strict'
import { randomAlphabet, randomString, uuidv4, uuidv7 } from '../src/lib/uuid-utils.js'

test('uuidv4 returns version 4 RFC 9562 identifiers', () => {
  const pattern = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  for (let index = 0; index < 50; index += 1) assert.match(uuidv4(), pattern)
})

test('uuidv4 values are distinct', () => {
  const values = new Set(Array.from({ length: 200 }, () => uuidv4()))
  assert.equal(values.size, 200)
})

test('uuidv7 returns version 7 identifiers with the timestamp bits', () => {
  const now = 1767225600000
  const id = uuidv7(now)
  assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
  const timestamp = BigInt(`0x${id.replace(/-/g, '').slice(0, 12)}`)
  assert.equal(timestamp, BigInt(now))
})

test('randomAlphabet includes only selected character classes', () => {
  assert.match(randomAlphabet({ uppercase: true, lowercase: false, digits: false, symbols: false }), /^[A-Z]+$/)
  assert.match(randomAlphabet({ uppercase: false, lowercase: true, digits: false, symbols: false }), /^[a-z]+$/)
  assert.match(randomAlphabet({ uppercase: false, lowercase: false, digits: true, symbols: false }), /^[0-9]+$/)
  assert.equal(randomAlphabet({ uppercase: false, lowercase: false, digits: false, symbols: false }), '')
  assert.ok(randomAlphabet({ symbols: true }).includes('@'))
})

test('randomString returns requested length and character classes', () => {
  assert.match(randomString(64, { uppercase: true, lowercase: true, digits: true, symbols: false }), /^[A-Za-z0-9]{64}$/)
  assert.match(randomString(32, { uppercase: false, lowercase: true, digits: false, symbols: false }), /^[a-z]{32}$/)
  const symbols = randomString(48, { uppercase: false, lowercase: false, digits: false, symbols: true })
  assert.equal(symbols.length, 48)
  assert.doesNotMatch(symbols, /[A-Za-z0-9]/)
})

test('randomString rejects an empty charset and invalid lengths', () => {
  assert.throws(
    () => randomString(8, { uppercase: false, lowercase: false, digits: false, symbols: false }),
    (error) => error.code === 'noCharset',
  )
  assert.throws(() => randomString(0, { lowercase: true }), (error) => error.code === 'invalidLength')
  assert.throws(() => randomString(5000, { lowercase: true }), (error) => error.code === 'invalidLength')
})
