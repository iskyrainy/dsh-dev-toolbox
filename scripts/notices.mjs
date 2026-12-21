/**
 * Regenerate THIRD_PARTY_NOTICES.md from the installed dependency metadata.
 * Run after `npm install` when Mermaid or jsdiff changes.
 */

import { readFile, writeFile, access } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const seen = new Map()

async function readFileIfPresent(relative) {
  try {
    await access(path.join(root, relative))
    return await readFile(path.join(root, relative), 'utf8')
  } catch {
    return ''
  }
}

async function licenseOf(name, pkg) {
  if (typeof pkg.license === 'string') return pkg.license
  if (Array.isArray(pkg.licenses) && pkg.licenses.length > 0) {
    return pkg.licenses.map((entry) => entry.type ?? entry).join(' OR ')
  }
  for (const file of ['LICENSE', 'license', 'LICENSE.md', 'license.md']) {
    const text = await readFileIfPresent(path.join('node_modules', name, file))
    if (!text) continue
    if (/The MIT License|MIT License/i.test(text)) return 'MIT'
    if (/ISC License/i.test(text)) return 'ISC'
    if (/BSD 3-Clause/i.test(text)) return 'BSD-3-Clause'
    if (/Apache License/i.test(text)) return 'Apache-2.0'
    if (/Mozilla Public License/i.test(text)) return 'MPL-2.0'
  }
  return 'UNKNOWN'
}

async function visit(name) {
  if (seen.has(name)) return
  const raw = await readFileIfPresent(path.join('node_modules', name, 'package.json'))
  if (!raw) {
    seen.set(name, { name, version: '?', license: 'UNKNOWN' })
    return
  }
  const pkg = JSON.parse(raw)
  seen.set(name, { name, version: pkg.version ?? '?', license: await licenseOf(name, pkg) })
  for (const dependency of Object.keys(pkg.dependencies ?? {})) await visit(dependency)
}

await visit('mermaid')
await visit('diff')

const packages = [...seen.values()]
  .filter((entry) => !entry.name.startsWith('@types/'))
  .sort((left, right) => left.name.localeCompare(right.name))

const table = packages
  .map((entry) => `| ${entry.name} | ${entry.version} | ${entry.license} |`)
  .join('\n')

const mermaidLicense = await readFileIfPresent('node_modules/mermaid/LICENSE')
const diffLicense = await readFileIfPresent('node_modules/diff/LICENSE')

const document = `# Third-party notices

Developer toolbox bundles the following third-party software into its browser client. Mermaid and jsdiff (the package \`diff\`) are direct dependencies; the remaining rows are their transitive runtime dependencies. Type-only declaration packages and build tooling are not part of the distributed client and are omitted.

## Bundled packages

| Package | Version | License |
| --- | --- | --- |
${table}

## Mermaid

Mermaid ${packages.find((entry) => entry.name === 'mermaid')?.version ?? ''} — MIT

\`\`\`text
${mermaidLicense.trim()}
\`\`\`

## jsdiff

diff ${packages.find((entry) => entry.name === 'diff')?.version ?? ''} — BSD-3-Clause

\`\`\`text
${diffLicense.trim()}
\`\`\`

This table is generated from the installed package metadata by \`scripts/notices.mjs\`. The compiled client keeps upstream license banners where the publisher supplied them; refer to each package's distributed license file for the full text of the other licenses listed above.
`

await writeFile(path.join(root, 'THIRD_PARTY_NOTICES.md'), document)
console.log(`Wrote THIRD_PARTY_NOTICES.md with ${packages.length} bundled packages`)
