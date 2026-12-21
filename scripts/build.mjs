/**
 * Build the browser Client module. React comes from the page's module table;
 * Mermaid, jsdiff, and the page code are bundled into one module artifact that
 * registers through window.__ModuleLoader__.load.
 */

import { build } from 'esbuild'
import { readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const pkg = JSON.parse(await readFile(path.join(root, 'package.json'), 'utf8'))
const clientExport = pkg.exports?.['./client']
if (typeof clientExport !== 'string') throw new Error('package.json is missing ./client')

const started = Date.now()
const result = await build({
  absWorkingDir: root,
  entryPoints: [path.join(root, 'src/app.jsx')],
  outfile: path.join(root, clientExport),
  bundle: true,
  write: false,
  format: 'iife',
  globalName: 'DshDevToolbox',
  platform: 'browser',
  target: ['chrome100', 'safari15', 'firefox100'],
  minify: true,
  legalComments: 'eof',
  jsx: 'transform',
  jsxFactory: 'React.createElement',
  jsxFragment: 'React.Fragment',
  loader: { '.css': 'text' },
  define: { 'process.env.NODE_ENV': '"production"' },
  logLevel: 'info',
})

const bundle = result.outputFiles.find((file) => file.path.endsWith('.js') || file.path.endsWith('client.js'))
if (!bundle) throw new Error('esbuild produced no JavaScript output')

const wrapper = `/*! ${pkg.name} ${pkg.version} — local developer toolbox for DeepSeek Harness. */
window.__ModuleLoader__.load({
  id: ${JSON.stringify(pkg.name)},
  factory(require) {
    const React = require('react');
${bundle.text}
    return DshDevToolbox.createPlugin();
  },
});
`

await writeFile(path.join(root, clientExport), wrapper)
console.log(`Built ${path.basename(clientExport)} (${(Buffer.byteLength(wrapper) / 1024 / 1024).toFixed(2)} MiB) in ${Date.now() - started} ms`)
