import test from 'node:test'
import assert from 'node:assert/strict'
import { isCompatibleStoredValue } from '../src/hooks.js'

test('stored values must match the initial value shape', () => {
  assert.equal(isCompatibleStoredValue('text', 'initial'), true)
  assert.equal(isCompatibleStoredValue(null, 'initial'), false)
  assert.equal(isCompatibleStoredValue(24, 24), true)
  assert.equal(isCompatibleStoredValue('24', 24), false)
  assert.equal(isCompatibleStoredValue(true, false), true)
  assert.equal(isCompatibleStoredValue(1, true), false)
  assert.equal(isCompatibleStoredValue([1, 2], []), true)
  assert.equal(isCompatibleStoredValue({ a: 1 }, { b: 2 }), true)
  assert.equal(isCompatibleStoredValue([], {}), false)
  assert.equal(isCompatibleStoredValue(1, null), false)
  assert.equal(isCompatibleStoredValue(null, null), true)
})
