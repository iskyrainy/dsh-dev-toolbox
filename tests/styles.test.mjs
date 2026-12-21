import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const ALLOWED_TOKENS = new Set([
  '--dsw-alias-bg-base',
  '--dsw-alias-bg-layer-1',
  '--dsw-alias-bg-layer-2',
  '--dsw-alias-bg-overlay',
  '--dsw-alias-border-l1',
  '--dsw-alias-border-l2',
  '--dsw-alias-brand-primary',
  '--dsw-alias-label-primary',
  '--dsw-alias-label-secondary',
  '--dsw-alias-state-error-primary',
  '--dsw-alias-state-idle-primary',
  '--dsw-alias-state-success-primary',
  '--dsw-alias-state-warn-primary',
  '--dsw-specific-sidebar-fill',
])
const ALLOWED_FRAME_VARIABLES = new Set([
  '--dsh-frame-top-clearance',
  '--dsh-frame-leading-clearance',
])

function stripCommentsAndStrings(css) {
  return css
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/"(?:\\.|[^"\\])*"/g, '""')
    .replace(/'(?:\\.|[^'\\])*'/g, "''")
}

function count(text, character) {
  return [...text].filter((value) => value === character).length
}

test('the stylesheet has balanced braces and parentheses', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8')
  const stripped = stripCommentsAndStrings(css)
  assert.equal(count(stripped, '{'), count(stripped, '}'))
  assert.equal(count(stripped, '('), count(stripped, ')'))
})

test('the stylesheet uses only inspected host color and frame tokens', async () => {
  const css = await readFile(path.join(root, 'src/styles.css'), 'utf8')
  const references = new Set(css.match(/--dsw-[a-z0-9-]+/g) ?? [])
  for (const token of references) {
    assert.ok(ALLOWED_TOKENS.has(token), token)
  }
  const frameVariables = new Set(css.match(/--dsh-[a-z0-9-]+/g) ?? [])
  for (const variable of frameVariables) {
    assert.ok(ALLOWED_FRAME_VARIABLES.has(variable), variable)
  }
  assert.equal(css.includes('--dsw-static-'), false)
})

test('source files do not import Harness Client packages', async () => {
  const files = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(target)
      else files.push(target)
    }
  }
  await walk(path.join(root, 'src'))
  for (const file of files.filter((name) => /\.(?:js|jsx)$/.test(name))) {
    const source = await readFile(file, 'utf8')
    assert.doesNotMatch(source, /(?:from|import\(|require\()\s*['"]@deepseek-ai\//, file)
  }
})

test('downloads stay inside the page instead of appending to document.body', async () => {
  const files = []
  async function walk(directory) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const target = path.join(directory, entry.name)
      if (entry.isDirectory()) await walk(target)
      else files.push(target)
    }
  }
  await walk(path.join(root, 'src'))
  for (const file of files.filter((name) => /\.(?:js|jsx)$/.test(name))) {
    const source = await readFile(file, 'utf8')
    assert.doesNotMatch(source, /document\.body\.appendChild/, file)
  }
})
