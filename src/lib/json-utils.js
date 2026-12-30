/** Pure JSON helpers used by the JSON tool and its unit tests. */

/** Parse JSON, reporting the parser message and, when available, line and column. */
export function parseJson(text) {
  if (typeof text !== 'string' || text.trim() === '') {
    return { ok: false, empty: true, message: '', line: null, column: null }
  }
  try {
    return { ok: true, value: JSON.parse(text) }
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error)
    return { ok: false, empty: false, message, ...locateJsonError(message, text) }
  }
}

/** Extract a 1-based line and column from the common engine messages. */
export function locateJsonError(message, text) {
  const source = String(message ?? '')
  const positionMatch = /position (\d+)/i.exec(source)
  if (positionMatch) {
    const position = Math.min(Number(positionMatch[1]), text.length)
    const before = text.slice(0, position)
    const line = before.split('\n').length
    const lastBreak = before.lastIndexOf('\n')
    return { line, column: position - lastBreak }
  }
  const lineColumnMatch = /line (\d+) column (\d+)/i.exec(source)
  if (lineColumnMatch) {
    return { line: Number(lineColumnMatch[1]), column: Number(lineColumnMatch[2]) }
  }
  return { line: null, column: null }
}

function serializeSorted(value, indent, level, pretty) {
  if (Array.isArray(value)) {
    if (value.length === 0) return '[]'
    const nextLevel = level + 1
    const inner = pretty ? `\n${indent.repeat(nextLevel)}` : ''
    const closing = pretty ? `\n${indent.repeat(level)}` : ''
    const items = value.map((item) => `${inner}${serializeSorted(item, indent, nextLevel, pretty)}`)
    return `[${items.join(',')}${closing}]`
  }
  if (value !== null && typeof value === 'object') {
    const keys = Object.keys(value).sort()
    if (keys.length === 0) return '{}'
    const nextLevel = level + 1
    const inner = pretty ? `\n${indent.repeat(nextLevel)}` : ''
    const closing = pretty ? `\n${indent.repeat(level)}` : ''
    const items = keys.map((key) => `${inner}${JSON.stringify(key)}:${pretty ? ' ' : ''}${serializeSorted(value[key], indent, nextLevel, pretty)}`)
    return `{${items.join(',')}${closing}}`
  }
  return JSON.stringify(value)
}

/**
 * Serialize a parsed JSON value, optionally sorting every object's keys.
 * Sorted output is written directly so integer-like keys and a literal
 * "__proto__" key keep their sorted positions instead of following the
 * ordinary-object enumeration rules.
 */
export function stringifyJson(value, { minify = false, indent = '  ', sortKeys = false } = {}) {
  if (!sortKeys) return JSON.stringify(value, null, minify ? undefined : indent)
  return serializeSorted(value, indent, 0, !minify)
}

/**
 * Serialize a JSON value to minified text and then escape it as a JSON string
 * literal with outer quotes, suitable for embedding in source code or config.
 */
export function minifyEscapedJson(value, { sortKeys = false } = {}) {
  return JSON.stringify(stringifyJson(value, { minify: true, sortKeys }))
}

/** Count nodes and maximum nesting depth without recursion. */
export function countJson(value) {
  let nodes = 0
  let depth = 0
  const stack = [{ value, depth: 0 }]
  while (stack.length > 0) {
    const current = stack.pop()
    nodes += 1
    if (current.depth > depth) depth = current.depth
    if (Array.isArray(current.value)) {
      for (const item of current.value) stack.push({ value: item, depth: current.depth + 1 })
    } else if (current.value !== null && typeof current.value === 'object') {
      for (const item of Object.values(current.value)) {
        stack.push({ value: item, depth: current.depth + 1 })
      }
    }
  }
  return { nodes, depth }
}

/** UTF-8 byte count of a string. */
export function byteLength(text) {
  if (typeof TextEncoder === 'undefined') return text.length
  return new TextEncoder().encode(text).length
}

/** Tokenize serialized JSON for syntax highlighting. */
export function tokenizeJson(text) {
  const tokens = []
  const pattern = /("(?:\\.|[^"\\])*")|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|\b(true|false|null)\b|([{}[\],:])|(\s+)/g
  let last = 0
  let match
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) tokens.push({ type: 'plain', value: text.slice(last, match.index) })
    if (match[1] !== undefined) {
      const isKey = /^\s*:/.test(text.slice(pattern.lastIndex))
      tokens.push({ type: isKey ? 'key' : 'string', value: match[1] })
    } else if (match[2] !== undefined) {
      tokens.push({ type: 'number', value: match[2] })
    } else if (match[3] !== undefined) {
      tokens.push({ type: match[3] === 'null' ? 'null' : 'bool', value: match[3] })
    } else if (match[4] !== undefined) {
      tokens.push({ type: 'punct', value: match[4] })
    } else if (match[5] !== undefined) {
      tokens.push({ type: 'plain', value: match[5] })
    }
    last = pattern.lastIndex
  }
  if (last < text.length) tokens.push({ type: 'plain', value: text.slice(last) })
  return tokens
}
