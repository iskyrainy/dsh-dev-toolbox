/** Pure Unix timestamp and local date-time helpers. */

const NUMERIC = /^[+-]?(?:\d+\.?\d*|\.\d+)$/

/** Guess whether a timestamp is in seconds or milliseconds from its magnitude. */
export function detectTimestampUnit(raw) {
  const text = String(raw ?? '').trim()
  if (!NUMERIC.test(text)) return null
  const magnitude = Math.abs(Number(text))
  if (!Number.isFinite(magnitude)) return null
  return magnitude >= 1e11 ? 'ms' : 's'
}

/**
 * Parse a numeric timestamp and return the instant in milliseconds.
 * @returns {{ok: true, ms: number, date: Date, unit: 's'|'ms'} | {ok: false, code: 'empty'|'invalid'}}
 */
export function parseTimestamp(raw, unit = 'auto') {
  const text = String(raw ?? '').trim()
  if (text === '') return { ok: false, code: 'empty' }
  if (!NUMERIC.test(text)) return { ok: false, code: 'invalid' }
  const value = Number(text)
  if (!Number.isFinite(value)) return { ok: false, code: 'invalid' }
  const resolved = unit === 'auto' ? detectTimestampUnit(text) : unit
  if (resolved !== 's' && resolved !== 'ms') return { ok: false, code: 'invalid' }
  const ms = resolved === 's' ? value * 1000 : value
  const date = new Date(ms)
  if (Number.isNaN(date.getTime())) return { ok: false, code: 'invalid' }
  return { ok: true, ms, date, unit: resolved }
}

function pad(value, length = 2) {
  return String(value).padStart(length, '0')
}

/** Format an instant for an <input type="datetime-local" step="1"> value. */
export function toDateTimeLocalValue(date) {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:${pad(date.getSeconds())}`
}

/** Parse a browser-local date-time value with optional seconds and fractions. */
export function localDateTimeToMs(value) {
  const text = String(value ?? '').trim()
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(text)
  if (!match) return null
  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const hour = Number(match[4])
  const minute = Number(match[5])
  const second = match[6] === undefined ? 0 : Number(match[6])
  const millisecond = match[7] === undefined ? 0 : Number(match[7].padEnd(3, '0'))
  if (year < 1 || month < 1 || month > 12 || day < 1 || day > 31) return null
  if (hour > 23 || minute > 59 || second > 59) return null
  const date = new Date(2000, 0, 1, 0, 0, 0, 0)
  date.setFullYear(year, month - 1, day)
  date.setHours(hour, minute, second, millisecond)
  if (
    date.getFullYear() !== year
    || date.getMonth() !== month - 1
    || date.getDate() !== day
    || date.getHours() !== hour
    || date.getMinutes() !== minute
    || date.getSeconds() !== second
  ) {
    return null
  }
  return date.getTime()
}

/** Format an instant with the platform's localized full date and time. */
export function formatDateTime(ms, locale = 'en-US', utc = false) {
  const options = { dateStyle: 'full', timeStyle: 'medium' }
  if (utc) options.timeZone = 'UTC'
  try {
    return new Intl.DateTimeFormat(locale, options).format(new Date(ms))
  } catch {
    return new Date(ms).toLocaleString()
  }
}

/** Localized relative phrase such as "3 minutes ago" or "in 2 days". */
export function formatRelativeTime(ms, now, locale = 'en-US') {
  const diff = ms - now
  const magnitude = Math.abs(diff)
  let formatter
  try {
    formatter = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  } catch {
    formatter = new Intl.RelativeTimeFormat('en-US', { numeric: 'auto' })
  }
  if (magnitude < 1000) return formatter.format(0, 'second')
  const units = [
    ['year', 365.25 * 24 * 60 * 60 * 1000],
    ['month', 30.44 * 24 * 60 * 60 * 1000],
    ['day', 24 * 60 * 60 * 1000],
    ['hour', 60 * 60 * 1000],
    ['minute', 60 * 1000],
  ]
  for (const [unit, size] of units) {
    if (magnitude >= size) return formatter.format(Math.round(diff / size), unit)
  }
  return formatter.format(Math.round(diff / 1000), 'second')
}

/** Current browser time zone name, or a generic fallback. */
export function localTimeZoneName() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local'
  } catch {
    return 'Local'
  }
}

/** UTC offset label such as "UTC+08:00" for an instant in the browser zone. */
export function formatUtcOffset(ms) {
  const offset = -new Date(ms).getTimezoneOffset()
  const sign = offset >= 0 ? '+' : '-'
  const absolute = Math.abs(offset)
  return `UTC${sign}${pad(Math.floor(absolute / 60))}:${pad(absolute % 60)}`
}

/** ISO-8601 UTC text for a timestamp in milliseconds. */
export function formatIso(ms) {
  return new Date(ms).toISOString()
}
