import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { en, zh } from '../src/locales.js'

const placeholders = (value) => [...value.matchAll(/\{(\w+)\}/g)].map((match) => match[1]).sort()

test('Chinese and English dictionaries have the same keys', () => {
  assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort())
})

test('every dictionary value is a non-empty string', () => {
  for (const [key, value] of Object.entries({ ...zh, ...en })) {
    assert.equal(typeof value, 'string', key)
    assert.ok(value.trim().length > 0, key)
  }
})

test('interpolation placeholders match across languages', () => {
  for (const key of Object.keys(zh)) {
    assert.deepEqual(placeholders(zh[key]), placeholders(en[key]), key)
  }
})

test('locale metadata is present in both languages and declares no preview image', async () => {
  for (const locale of ['en', 'zh']) {
    const file = new URL(`../locale/${locale}.json`, import.meta.url)
    const metadata = JSON.parse(await readFile(file, 'utf8'))
    assert.ok(metadata.meta, locale)
    assert.equal(typeof metadata.meta.title, 'string', locale)
    assert.ok(metadata.meta.title.trim().length > 0, locale)
    assert.equal(typeof metadata.meta.description, 'string', locale)
    assert.ok(metadata.meta.description.trim().length > 0, locale)
    assert.equal('detail' in metadata.meta, false, locale)
  }
})

test('metadata explains the capability, usage, and local processing', async () => {
  const enMeta = JSON.parse(await readFile(new URL('../locale/en.json', import.meta.url), 'utf8')).meta
  assert.match(enMeta.title, /Developer toolbox/)
  assert.match(enMeta.description, /sidebar/i)
  assert.match(enMeta.description, /locally/i)
  assert.match(enMeta.description, /Mermaid/)
})
