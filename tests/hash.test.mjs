import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { digestHex, HASH_ALGORITHMS, HashError } from '../src/lib/hash-utils.js'

const KNOWN = {
  'SHA-1': 'a9993e364706816aba3e25717850c26c9cd0d89d',
  'SHA-256': 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad',
  'SHA-384': 'cb00753f45a35e8bb5a03d699ac65007272c32ab0eded1631a8b605a43ff5bed8086072ba1e7cc2358baeca134c825a7',
  'SHA-512': 'ddaf35a193617abacc417349ae20413112e6fa4e89a97ea20a9eeee64b55d39a2192992a274fc1a836ba3c23a3feebbd454d4423643ce80e2a9ac94fa54ca49f',
}

test('digestHex matches known SHA digests of "abc"', async () => {
  for (const algorithm of HASH_ALGORITHMS) {
    assert.equal(await digestHex(algorithm, 'abc'), KNOWN[algorithm], algorithm)
  }
})

test('digestHex accepts names without a hyphen', async () => {
  assert.equal(await digestHex('sha256', 'abc'), KNOWN['SHA-256'])
  assert.equal(await digestHex('sha1', 'abc'), KNOWN['SHA-1'])
})

test('digestHex matches Node crypto for UTF-8 text', async () => {
  const text = '开发工具箱 🚀 line one\nline two'
  for (const algorithm of HASH_ALGORITHMS) {
    const expected = createHash(algorithm.toLowerCase().replace('-', '')).update(text, 'utf8').digest('hex')
    assert.equal(await digestHex(algorithm, text), expected)
  }
})

test('digestHex hashes the empty string', async () => {
  const expected = createHash('sha256').update('').digest('hex')
  assert.equal(await digestHex('SHA-256', ''), expected)
})

test('digestHex rejects unsupported algorithms', async () => {
  await assert.rejects(
    () => digestHex('MD5', 'abc'),
    (error) => error instanceof HashError && error.code === 'unsupportedAlgorithm',
  )
})
