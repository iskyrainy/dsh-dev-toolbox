import test from 'node:test'
import assert from 'node:assert/strict'
import {
  convertUuidBinary, databaseBinaryToUuid, randomAlphabet, randomString,
  uuidToCompact, uuidToDashed, uuidToDatabaseBinary, uuidv4, uuidv7,
} from '../src/lib/uuid-utils.js'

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

test('UUID dash conversion normalizes dashed and compact inputs', () => {
  const dashed = '550e8400-e29b-41d4-a716-446655440000'
  const compact = '550e8400e29b41d4a716446655440000'
  assert.equal(uuidToDashed(compact), dashed)
  assert.equal(uuidToDashed(compact.toUpperCase()), dashed)
  assert.equal(uuidToDashed(`{${dashed}}`), dashed)
  assert.equal(uuidToCompact(dashed), compact)
  assert.equal(uuidToCompact(`{${compact.toUpperCase()}}`), compact)
})

test('UUID conversion rejects malformed UUIDs', () => {
  for (const value of [
    '',
    '550e8400e29b41d4a71644665544000',
    '550e8400e29b41d4a71644665544000g',
    '550e8400e29b-41d4-a716-446655440000',
    '{550e8400-e29b-41d4-a716-446655440000',
  ]) {
    assert.throws(() => uuidToDashed(value), (error) => error.code === 'invalidUuid')
    assert.throws(() => uuidToCompact(value), (error) => error.code === 'invalidUuid')
  }
})

test('database binary conversion uses a 16-byte 0x hex representation', () => {
  const dashed = '550e8400-e29b-41d4-a716-446655440000'
  const hex = '550e8400e29b41d4a716446655440000'
  assert.equal(uuidToDatabaseBinary(dashed), `0x${hex}`)
  assert.equal(uuidToDatabaseBinary('{550E8400-E29B-41D4-A716-446655440000}'), `0x${hex}`)
  assert.equal(databaseBinaryToUuid(`0x${hex}`), dashed)
  assert.equal(databaseBinaryToUuid(dashed), dashed)
  assert.equal(databaseBinaryToUuid(hex), dashed)
  assert.equal(databaseBinaryToUuid('55 0e 84 00 e2 9b 41 d4 a7 16 44 66 55 44 00 00'), dashed)
  assert.equal(databaseBinaryToUuid('55:0e:84:00:e2:9b:41:d4:a7:16:44:66:55:44:00:00'), dashed)
  assert.equal(databaseBinaryToUuid("X'550E8400E29B41D4A716446655440000'"), dashed)
  assert.equal(databaseBinaryToUuid('\\x550e8400e29b41d4a716446655440000'), dashed)
})

test('database binary conversion rejects malformed binary values', () => {
  for (const value of [
    '',
    '0x',
    '550e8400e29b41d4a71644665544000',
    '0x550e8400e29b41d4a71644665544000g',
    '0x550e8400e29b41d4a71644665544000000',
  ]) {
    assert.throws(() => databaseBinaryToUuid(value), (error) => error.code === 'invalidBinary')
  }
  assert.throws(() => uuidToDatabaseBinary('not-a-uuid'), (error) => error.code === 'invalidUuid')
})

test('convertUuidBinary accepts UUID or binary and returns both forms', () => {
  const compact = '550e8400e29b41d4a716446655440000'
  const expected = {
    uuid: '550e8400-e29b-41d4-a716-446655440000',
    compact,
    binary: `0x${compact}`,
  }
  assert.deepEqual(convertUuidBinary('550e8400-e29b-41d4-a716-446655440000'), expected)
  assert.deepEqual(convertUuidBinary('0x550E8400E29B41D4A716446655440000'), expected)
  assert.throws(() => convertUuidBinary('not-a-uuid'), (error) => error.code === 'invalidBinary')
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
