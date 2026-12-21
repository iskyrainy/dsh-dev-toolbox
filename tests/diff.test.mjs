import test from 'node:test'
import assert from 'node:assert/strict'
import { computeDiff, splitLines } from '../src/lib/diff-utils.js'

test('splitLines normalizes line endings and handles empty text', () => {
  assert.deepEqual(splitLines(''), [])
  assert.deepEqual(splitLines('a\nb\n'), ['a', 'b', ''])
  assert.deepEqual(splitLines('a\r\nb\rc'), ['a', 'b', 'c'])
})

test('computeDiff pairs modified lines and counts lines', () => {
  const diff = computeDiff('a\nb\nc', 'a\nB\nc\nd')
  assert.equal(diff.changed, true)
  assert.equal(diff.added, 2)
  assert.equal(diff.removed, 1)
  assert.deepEqual(diff.rows.map((row) => row.type), ['same', 'changed', 'same', 'added'])
  assert.deepEqual(diff.rows[1].left, { no: 2, text: 'b' })
  assert.deepEqual(diff.rows[1].right, { no: 2, text: 'B' })
  assert.equal(diff.rows[3].left, null)
  assert.deepEqual(diff.rows[3].right, { no: 4, text: 'd' })
})

test('computeDiff reports identical and empty texts', () => {
  const identical = computeDiff('same\ntext', 'same\ntext')
  assert.equal(identical.changed, false)
  assert.equal(identical.added, 0)
  assert.equal(identical.removed, 0)
  assert.deepEqual(computeDiff('', ''), { rows: [], added: 0, removed: 0, changed: false })
})

test('computeDiff handles additions and removals on one side', () => {
  const added = computeDiff('', 'new')
  assert.equal(added.changed, true)
  assert.equal(added.added, 1)
  assert.deepEqual(added.rows, [{ left: null, right: { no: 1, text: 'new' }, type: 'added' }])

  const removed = computeDiff('old', '')
  assert.equal(removed.changed, true)
  assert.equal(removed.removed, 1)
  assert.deepEqual(removed.rows, [{ left: { no: 1, text: 'old' }, right: null, type: 'removed' }])
})

test('computeDiff ignores CRLF-versus-LF differences', () => {
  const diff = computeDiff('a\r\nb\r\n', 'a\nb\n')
  assert.equal(diff.changed, false)
})

test('computeDiff keeps a trailing blank line as a line difference', () => {
  const diff = computeDiff('a\n', 'a')
  assert.equal(diff.changed, true)
  assert.equal(diff.removed, 1)
  assert.equal(diff.rows.at(-1).type, 'removed')
})
