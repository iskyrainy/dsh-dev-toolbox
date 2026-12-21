import test from 'node:test'
import assert from 'node:assert/strict'
import { collectMatches, highlightSegments } from '../src/lib/regex-utils.js'

test('collectMatches finds every global match with its index', () => {
  const result = collectMatches('a', 'g', 'banana')
  assert.equal(result.ok, true)
  assert.deepEqual(result.matches.map((match) => match.index), [1, 3, 5])
  assert.deepEqual(result.matches.map((match) => match.value), ['a', 'a', 'a'])
  assert.equal(result.truncated, false)
})

test('collectMatches respects case-insensitive and non-global flags', () => {
  assert.equal(collectMatches('a', 'i', 'banana').matches.length, 1)
  assert.equal(collectMatches('a', 'gi', 'BANANA').matches.length, 3)
  assert.equal(collectMatches('a', 'g', 'banana').global, true)
  assert.equal(collectMatches('a', '', 'banana').global, false)
})

test('collectMatches reports capture groups, including undefined groups', () => {
  const result = collectMatches('(a)(b)?', 'g', 'ab a')
  assert.equal(result.ok, true)
  assert.deepEqual(result.matches[0].groups, ['a', 'b'])
  assert.deepEqual(result.matches[1].groups, ['a', undefined])
})

test('collectMatches returns empty matches for anchors', () => {
  const result = collectMatches('^', 'gm', 'a\nb')
  assert.equal(result.ok, true)
  assert.equal(result.matches.length, 2)
  assert.deepEqual(result.matches.map((match) => match.value), ['', ''])
})

test('collectMatches exposes truncation when the limit is reached', () => {
  const result = collectMatches('a', 'g', 'banana', 2)
  assert.equal(result.ok, true)
  assert.equal(result.matches.length, 2)
  assert.equal(result.truncated, true)
})

test('collectMatches does not mark an exact-limit result as truncated', () => {
  const exact = collectMatches('a', 'g', 'aa', 2)
  assert.equal(exact.matches.length, 2)
  assert.equal(exact.truncated, false)
  const over = collectMatches('a', 'g', 'aaa', 2)
  assert.equal(over.matches.length, 2)
  assert.equal(over.truncated, true)
})

test('collectMatches reports invalid patterns and flags', () => {
  const badPattern = collectMatches('(', 'g', 'abc')
  assert.equal(badPattern.ok, false)
  assert.ok(badPattern.message.length > 0)
  const badFlags = collectMatches('a', 'z', 'abc')
  assert.equal(badFlags.ok, false)
})

test('collectMatches handles empty text', () => {
  assert.deepEqual(collectMatches('a', 'g', ''), { ok: true, matches: [], truncated: false, global: true })
  const anchors = collectMatches('^$', 'g', '')
  assert.equal(anchors.ok, true)
  assert.equal(anchors.matches.length, 1)
  assert.equal(anchors.matches[0].index, 0)
  assert.equal(anchors.matches[0].value, '')
})

test('highlightSegments marks matched and unmatched text', () => {
  const segments = highlightSegments('a@b.com and c@d.org', [
    { index: 0, value: 'a@b.com' },
    { index: 12, value: 'c@d.org' },
  ])
  assert.deepEqual(segments, [
    { text: 'a@b.com', match: true, zero: false },
    { text: ' and ', match: false, zero: false },
    { text: 'c@d.org', match: true, zero: false },
  ])
})

test('highlightSegments preserves zero-length matches as zero markers', () => {
  assert.deepEqual(highlightSegments('ab', [{ index: 1, value: '' }]), [
    { text: 'a', match: false, zero: false },
    { text: '', match: true, zero: true },
    { text: 'b', match: false, zero: false },
  ])
})
