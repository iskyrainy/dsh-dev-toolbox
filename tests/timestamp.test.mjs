import test from 'node:test'
import assert from 'node:assert/strict'
import {
  detectTimestampUnit, formatDateTime, formatIso, formatRelativeTime, formatUtcOffset,
  localDateTimeToMs, localTimeZoneName, parseTimestamp, toDateTimeLocalValue,
} from '../src/lib/timestamp-utils.js'

test('detectTimestampUnit recognizes seconds and milliseconds by magnitude', () => {
  assert.equal(detectTimestampUnit('1767225600'), 's')
  assert.equal(detectTimestampUnit('1767225600123'), 'ms')
  assert.equal(detectTimestampUnit('-1767225600'), 's')
  assert.equal(detectTimestampUnit('not a number'), null)
  assert.equal(detectTimestampUnit(''), null)
})

test('parseTimestamp converts seconds, milliseconds, and decimals', () => {
  assert.deepEqual(
    { ...parseTimestamp('1767225600'), date: undefined },
    { ok: true, ms: 1767225600000, unit: 's', date: undefined },
  )
  assert.equal(parseTimestamp('1767225600123').unit, 'ms')
  assert.equal(parseTimestamp('1767225600.5').ms, 1767225600500)
  assert.equal(parseTimestamp('0', 's').ms, 0)
  assert.equal(parseTimestamp('-1', 's').ms, -1000)
})

test('parseTimestamp rejects empty, malformed, unknown-unit, and out-of-range input', () => {
  assert.deepEqual(parseTimestamp(''), { ok: false, code: 'empty' })
  assert.deepEqual(parseTimestamp('   '), { ok: false, code: 'empty' })
  assert.deepEqual(parseTimestamp('12x'), { ok: false, code: 'invalid' })
  assert.deepEqual(parseTimestamp('10', 'minutes'), { ok: false, code: 'invalid' })
  assert.deepEqual(parseTimestamp('9999999999999999', 'ms'), { ok: false, code: 'invalid' })
})

test('localDateTimeToMs interprets the browser-local wall clock', () => {
  assert.equal(
    localDateTimeToMs('2026-12-21T10:35:31'),
    new Date(2026, 11, 21, 10, 35, 31).getTime(),
  )
  assert.equal(
    localDateTimeToMs('2026-12-21T10:35'),
    new Date(2026, 11, 21, 10, 35, 0).getTime(),
  )
  assert.equal(
    localDateTimeToMs('2026-12-21T10:35:31.25'),
    new Date(2026, 11, 21, 10, 35, 31, 250).getTime(),
  )
})

test('localDateTimeToMs rejects invalid dates and times', () => {
  assert.equal(localDateTimeToMs(''), null)
  assert.equal(localDateTimeToMs('2026-02-30T10:00:00'), null)
  assert.equal(localDateTimeToMs('2026-13-01T10:00:00'), null)
  assert.equal(localDateTimeToMs('2026-12-21T24:00:00'), null)
  assert.equal(localDateTimeToMs('2026-12-21 10:00:00'), null)
  assert.equal(localDateTimeToMs('not a date'), null)
})

test('toDateTimeLocalValue round-trips a whole-second local time', () => {
  const date = new Date(2026, 11, 21, 10, 35, 31)
  assert.equal(toDateTimeLocalValue(date), '2026-12-21T10:35:31')
  assert.equal(localDateTimeToMs(toDateTimeLocalValue(date)), date.getTime())
})

test('formatDateTime and formatIso render stable instants', () => {
  assert.match(formatDateTime(0, 'en-US', true), /1970/)
  assert.equal(formatIso(0), '1970-01-01T00:00:00.000Z')
})

test('formatRelativeTime uses the selected unit', () => {
  const now = Date.UTC(2026, 11, 21, 10, 0, 0)
  const formatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })
  assert.equal(formatRelativeTime(now - 2 * 24 * 60 * 60 * 1000, now, 'en-US'), formatter.format(-2, 'day'))
  assert.equal(formatRelativeTime(now - 60 * 60 * 1000, now, 'en-US'), formatter.format(-1, 'hour'))
  assert.equal(formatRelativeTime(now, now, 'en-US'), formatter.format(0, 'second'))
})

test('time zone helpers return displayable values', () => {
  assert.match(formatUtcOffset(Date.now()), /^UTC[+-]\d{2}:\d{2}$/)
  assert.ok(localTimeZoneName().length > 0)
})
