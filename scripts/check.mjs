/**
 * Static delivery checks that complement the unit tests. These verify the
 * manifest, display metadata, icon constraints, and the built Client entry
 * without starting a browser.
 */

import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { en, zh } from '../src/locales.js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const read = (relative) => readFile(path.join(root, relative), 'utf8')
const exists = async (relative) => {
  try {
    await stat(path.join(root, relative))
    return true
  } catch {
    return false
  }
}

const pkg = JSON.parse(await read('package.json'))
assert.equal(pkg.name, '@iskyrainy/dsh-dev-toolbox')
assert.equal(pkg.private, undefined)
assert.equal(pkg.repository?.url, 'git+https://github.com/iskyrainy/dsh-dev-toolbox.git')
assert.equal(typeof pkg.engines?.dsh, 'string')
assert.equal(pkg.publishConfig?.access, 'public')
assert.equal(pkg.type, 'module')
assert.equal(pkg.dsh?.bundle?.patch, './cordis.patch.yml')
assert.equal(pkg.dsh?.client?.platform, 'web')
assert.ok(Array.isArray(pkg.dsh?.client?.inject) && pkg.dsh.client.inject.length > 0)

for (const relative of [
  pkg.exports['.'], pkg.exports['./client'], pkg.exports['./icon'], pkg.dsh.bundle.patch,
  'locale/en.json', 'locale/zh.json', 'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md',
]) {
  assert.equal(typeof relative, 'string', 'export path')
  assert.ok(await exists(relative), `missing ${relative}`)
}

for (const pattern of [
  'index.js', 'client.js', 'cordis.patch.yml', 'locale/*.json', 'icon.svg',
  'README.md', 'LICENSE', 'THIRD_PARTY_NOTICES.md',
]) {
  assert.ok(pkg.files.includes(pattern), `files is missing ${pattern}`)
}

for (const locale of ['en', 'zh']) {
  const meta = JSON.parse(await read(`locale/${locale}.json`)).meta
  assert.ok(meta && meta.title && meta.description, `missing locale metadata for ${locale}`)
  assert.equal('detail' in meta, false, `unexpected preview document for ${locale}`)
}

assert.deepEqual(Object.keys(zh).sort(), Object.keys(en).sort(), 'locale dictionaries diverged')

const icon = await read('icon.svg')
assert.match(icon, /^<svg[\s>]/)
assert.match(icon, /viewBox="0 0 36 36"/)
assert.doesNotMatch(icon, /<script|<style|<image|<foreignObject|\sonload=/i)
assert.ok(Buffer.byteLength(icon) <= 256 * 1024, 'icon exceeds the 256 KiB limit')

const client = await read('client.js')
assert.ok(client.includes('window.__ModuleLoader__.load({'), 'client does not register with the module loader')
assert.ok(client.includes(`id: "${pkg.name}"`), 'client module id does not match the package name')
assert.ok(client.includes('DshDevToolbox.createPlugin()'), 'client does not return the plugin body')
assert.ok(client.length > 500_000, 'client looks too small to include the bundled renderer')

// Execute only the thin registration wrapper with a loader stub. The factory
// body (React, Mermaid, the DOM) stays unexecuted until the browser calls it.
let registration = null
new Function('window', client)({
  __ModuleLoader__: {
    load(spec) {
      registration = spec
    },
  },
})
assert.ok(registration, 'client did not call the module loader')
assert.equal(registration.id, pkg.name)
assert.equal(typeof registration.factory, 'function')

console.log(`check passed: ${pkg.name} ${pkg.version}, ${Object.keys(zh).length} copy keys, client ${(Buffer.byteLength(client) / 1024 / 1024).toFixed(2)} MiB`)
