/** Regular expression matching helpers. */

/**
 * Compile and scan a pattern, returning up to `limit` matches with groups.
 * A non-global pattern returns only its first match; zero-length matches are
 * preserved so lookarounds and anchors remain inspectable.
 * @returns {{ok: true, matches: Array, truncated: boolean, global: boolean} | {ok: false, message: string}}
 */
export function collectMatches(pattern, flags, text, limit = 200) {
  const flagString = String(flags ?? '')
  const global = flagString.includes('g')
  const scanFlags = global ? flagString : `${flagString}g`
  let regex
  try {
    regex = new RegExp(String(pattern ?? ''), scanFlags)
  } catch (error) {
    return { ok: false, message: error instanceof Error ? error.message : String(error) }
  }
  const matches = []
  let truncated = false
  for (const match of String(text ?? '').matchAll(regex)) {
    if (matches.length >= limit) {
      truncated = true
      break
    }
    matches.push({ index: match.index ?? 0, value: match[0], groups: match.slice(1) })
    if (!global) break
  }
  return { ok: true, matches, truncated, global }
}

/** Split text into plain and matched segments for highlighting. */
export function highlightSegments(text, matches) {
  const source = String(text ?? '')
  const segments = []
  let cursor = 0
  for (const match of matches) {
    const start = Math.max(0, Math.min(match.index, source.length))
    if (start > cursor) segments.push({ text: source.slice(cursor, start), match: false, zero: false })
    const value = match.value
    segments.push({ text: value, match: true, zero: value.length === 0 })
    cursor = start + value.length
  }
  if (cursor < source.length) segments.push({ text: source.slice(cursor), match: false, zero: false })
  return segments
}
