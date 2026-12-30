import test from 'node:test'
import assert from 'node:assert/strict'
import {
  byteLength, countJson, locateJsonError, minifyEscapedJson, parseJson, stringifyJson, tokenizeJson,
} from '../src/lib/json-utils.js'

test('parseJson parses valid JSON of every root type', () => {
  assert.deepEqual(parseJson('{"a": [1, true, null]}'), {
    ok: true,
    value: { a: [1, true, null] },
  })
  assert.equal(parseJson('null').value, null)
  assert.equal(parseJson('"text"').value, 'text')
  assert.equal(parseJson('42').value, 42)
})

test('parseJson distinguishes empty input from invalid input', () => {
  assert.equal(parseJson('   \n\t').empty, true)
  assert.equal(parseJson('   \n\t').ok, false)
  const invalid = parseJson('{"a": }')
  assert.equal(invalid.ok, false)
  assert.equal(invalid.empty, false)
  assert.ok(invalid.message.length > 0)
})

test('stringifyJson formats, minifies, and sorts nested keys', () => {
  const value = { b: 1, a: { d: 2, c: [3, 4] } }
  assert.equal(stringifyJson(value), '{\n  "b": 1,\n  "a": {\n    "d": 2,\n    "c": [\n      3,\n      4\n    ]\n  }\n}')
  assert.equal(stringifyJson(value, { minify: true }), '{"b":1,"a":{"d":2,"c":[3,4]}}')
  assert.equal(
    stringifyJson(value, { sortKeys: true }),
    '{\n  "a": {\n    "c": [\n      3,\n      4\n    ],\n    "d": 2\n  },\n  "b": 1\n}',
  )
  assert.equal(stringifyJson(value, { minify: true, sortKeys: true }), '{"a":{"c":[3,4],"d":2},"b":1}')
  assert.equal(stringifyJson(null), 'null')
})

test('stringifyJson leaves the input value untouched when sorting', () => {
  const value = { b: 1, a: 2 }
  stringifyJson(value, { sortKeys: true })
  assert.deepEqual(Object.keys(value), ['b', 'a'])
})

test('minifyEscapedJson produces a quoted, escaped single-line JSON string', () => {
  assert.equal(
    minifyEscapedJson({ a: 1, b: [true, null] }),
    '"{\\"a\\":1,\\"b\\":[true,null]}"',
  )
  const value = {
    message: 'a "quote"\nand a \\ backslash',
    items: ['开发', '工具'],
  }
  const minified = stringifyJson(value, { minify: true })
  const escaped = minifyEscapedJson(value)
  assert.equal(escaped, JSON.stringify(minified))
  assert.equal(escaped.includes('\n'), false)
  assert.equal(JSON.parse(escaped), minified)
  assert.deepEqual(JSON.parse(JSON.parse(escaped)), value)
  assert.match(escaped, /^".*"$/)
})

test('minifyEscapedJson honors key sorting', () => {
  assert.equal(
    minifyEscapedJson({ b: 1, a: { d: 2, c: 3 } }, { sortKeys: true }),
    '"{\\"a\\":{\\"c\\":3,\\"d\\":2},\\"b\\":1}"',
  )
  assert.equal(minifyEscapedJson(null), '"null"')
})

test('stringifyJson sorted mode keeps prototype and integer-like keys', () => {
  const value = JSON.parse('{"__proto__":{"polluted":true},"b":1,"10":2,"2":3}')
  const sorted = stringifyJson(value, { sortKeys: true })
  assert.equal(
    sorted,
    '{\n  "10": 2,\n  "2": 3,\n  "__proto__": {\n    "polluted": true\n  },\n  "b": 1\n}',
  )
  assert.equal(
    stringifyJson(value, { minify: true, sortKeys: true }),
    '{"10":2,"2":3,"__proto__":{"polluted":true},"b":1}',
  )
  const roundTrip = JSON.parse(sorted)
  assert.equal(Object.prototype.hasOwnProperty.call(roundTrip, '__proto__'), true)
  assert.deepEqual(roundTrip['__proto__'], { polluted: true })
})

test('countJson counts nodes and maximum depth', () => {
  assert.deepEqual(countJson({ a: [1, { b: 2 }] }), { nodes: 5, depth: 3 })
  assert.deepEqual(countJson('solo'), { nodes: 1, depth: 0 })
  assert.deepEqual(countJson(null), { nodes: 1, depth: 0 })
})

test('tokenizeJson identifies keys and values', () => {
  const significant = tokenizeJson('{"a": 1, "b": "x"}').filter((token) => token.type !== 'plain')
  assert.deepEqual(significant.map((token) => token.type), [
    'punct', 'key', 'punct', 'number', 'punct', 'key', 'punct', 'string', 'punct',
  ])
  assert.equal(significant[1].value, '"a"')
  assert.equal(significant[3].value, '1')
  assert.equal(significant[5].value, '"b"')
  assert.equal(significant[7].value, '"x"')
})

test('tokenizeJson preserves escaped quotes inside strings', () => {
  const string = tokenizeJson('{"a": "x\\"y"}').find((token) => token.type === 'string')
  assert.equal(string.value, '"x\\"y"')
})

test('byteLength counts UTF-8 bytes', () => {
  assert.equal(byteLength('abc'), 3)
  assert.equal(byteLength('你好'), 6)
  assert.equal(byteLength('🚀'), 4)
})

test('locateJsonError maps a byte position to a line and column', () => {
  const text = '{\n  "a": 1,\n  "b": }'
  assert.deepEqual(locateJsonError('Unexpected token } in JSON at position 19', text), { line: 3, column: 8 })
  assert.deepEqual(locateJsonError('Unexpected token } in JSON (line 3 column 8)', text), { line: 3, column: 8 })
  assert.deepEqual(locateJsonError('No location here', text), { line: null, column: null })
})
