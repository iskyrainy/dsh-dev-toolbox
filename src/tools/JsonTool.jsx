/** JSON parsing, formatting, minifying, escaping, and tree inspection. */

import { usePersistentState } from '../hooks.js'
import {
  parseJson, stringifyJson, countJson, byteLength, tokenizeJson, minifyEscapedJson,
} from '../lib/json-utils.js'
import {
  Button, Checkbox, CopyButton, EmptyState, ErrorNotice, Pane, Pill, Segmented, Select, Textarea, Toolbar, ToolbarGroup, ToolHeader,
} from '../components.jsx'
import {
  IconBraces, IconChevronRight, IconDownload, IconSparkles, IconTrash,
} from '../icons.jsx'

const JSON_SAMPLE = `{
  "name": "dsh-dev-toolbox",
  "version": "1.0.0",
  "features": ["json", "timestamp", "mermaid", "hash"],
  "settings": {
    "theme": "system",
    "telemetry": false,
    "retries": 3,
    "endpoints": [
      "https://api.example.com",
      "https://cdn.example.com"
    ]
  },
  "meta": {
    "updatedAt": "2026-01-01T00:00:00Z",
    "stars": 128,
    "experimental": null
  }
}\n`

function escapePointer(key) {
  return String(key).replace(/~/g, '~0').replace(/\//g, '~1')
}

function primitiveType(value) {
  if (value === null) return 'null'
  if (typeof value === 'string') return 'string'
  if (typeof value === 'number') return 'number'
  if (typeof value === 'boolean') return 'bool'
  return 'plain'
}

function primitiveText(value) {
  if (typeof value === 'string') return JSON.stringify(value)
  return String(value)
}

function JsonCode({ text }) {
  if (text.length > 200000) return <pre className="dtb-codeOut">{text}</pre>
  const tokens = tokenizeJson(text)
  return (
    <pre className="dtb-codeOut">
      {tokens.map((token, index) => (
        <span key={`${index}-${token.type}`} className={`dtb-token dtb-token--${token.type}`}>{token.value}</span>
      ))}
    </pre>
  )
}

function JsonTree({ value, t, expanded, onToggle }) {
  const rows = []
  const budget = { remaining: 3000 }
  let truncated = false

  const walk = (node, name, path, depth) => {
    if (budget.remaining <= 0) {
      truncated = true
      return
    }
    budget.remaining -= 1
    const isArray = Array.isArray(node)
    const isContainer = isArray || (node !== null && typeof node === 'object')
    const entries = isContainer
      ? (isArray ? node.map((item, index) => [String(index), item]) : Object.entries(node))
      : []
    const open = isContainer && entries.length > 0 && expanded.has(path)
    const nodeName = name === null ? t('json.root') : name
    const toggle = isContainer && entries.length > 0
      ? (
        <button
          type="button"
          className="dtb-treeToggle"
          aria-expanded={open}
          aria-label={t('json.toggleNode', { name: nodeName })}
          title={t('json.toggleNode', { name: nodeName })}
          onClick={() => onToggle(path)}
        >
          <IconChevronRight size={12} />
        </button>
      )
      : <span className="dtb-treeSpacer" aria-hidden="true" />

    let content
    if (!isContainer) {
      content = <span className={`dtb-treeValue dtb-token dtb-token--${primitiveType(node)}`}>{primitiveText(node)}</span>
    } else if (entries.length === 0) {
      content = <span className="dtb-treeValue dtb-treeBracket">{isArray ? '[]' : '{}'}</span>
    } else if (open) {
      content = <span className="dtb-treeValue dtb-treeBracket">{isArray ? '[' : '{'}</span>
    } else {
      content = (
        <span className="dtb-treeSummary">
          {isArray
            ? t('json.collapsedArray', { count: entries.length })
            : t('json.collapsedObject', { count: entries.length })}
        </span>
      )
    }

    rows.push(
      <div key={path} className="dtb-treeRow" style={{ paddingLeft: depth * 16 + 8 }}>
        {toggle}
        {name !== null ? (
          <>
            <span className="dtb-treeKey">{name}</span>
            <span className="dtb-treeBracket">: </span>
          </>
        ) : null}
        {content}
      </div>,
    )

    if (open) {
      for (const [key, child] of entries) {
        if (budget.remaining <= 0) {
          truncated = true
          break
        }
        walk(child, isArray ? `[${key}]` : key, `${path}/${escapePointer(key)}`, depth + 1)
      }
      if (!truncated) {
        rows.push(
          <div key={`${path}:close`} className="dtb-treeRow dtb-treeBracket" style={{ paddingLeft: depth * 16 + 8 }}>
            <span className="dtb-treeSpacer" aria-hidden="true" />
            {isArray ? ']' : '}'}
          </div>,
        )
      }
    }
  }

  walk(value, null, '$', 0)
  if (truncated) rows.push(<div key="dtb-tree-truncated" className="dtb-treeTruncated">{t('json.treeTruncated')}</div>)

  return <div className="dtb-tree">{rows}</div>
}

export default function JsonTool({ t, notify, download }) {
  const [input, setInput] = usePersistentState('json.input', JSON_SAMPLE)
  const [mode, setMode] = usePersistentState('json.mode', 'pretty')
  const [indent, setIndent] = usePersistentState('json.indent', '2')
  const [sortKeys, setSortKeys] = usePersistentState('json.sortKeys', false)
  const [view, setView] = usePersistentState('json.view', 'text')
  const [expanded, setExpanded] = React.useState(() => new Set(['$']))

  const parsed = React.useMemo(() => parseJson(input), [input])
  const root = parsed.ok ? parsed.value : undefined
  const locale = t('locale.code')

  const formatted = React.useMemo(() => {
    if (!parsed.ok) return { text: '', error: '' }
    const spaces = indent === 'tab' ? '\t' : indent === '4' ? '    ' : '  '
    try {
      const text = mode === 'escape'
        ? minifyEscapedJson(root, { sortKeys })
        : stringifyJson(root, { minify: mode === 'min', indent: spaces, sortKeys })
      return { text, error: '' }
    } catch (error) {
      return { text: '', error: error instanceof Error ? error.message : String(error) }
    }
  }, [parsed.ok, root, mode, indent, sortKeys])
  const output = formatted.text
  const formatError = formatted.error

  const stats = React.useMemo(() => {
    if (!parsed.ok) return null
    return { ...countJson(root), bytes: byteLength(input) }
  }, [parsed.ok, root, input])

  const toggleNode = (path) => {
    setExpanded((previous) => {
      const next = new Set(previous)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const loadSample = () => {
    setInput(JSON_SAMPLE)
    setExpanded(new Set(['$']))
  }

  const clearInput = () => {
    setInput('')
    setExpanded(new Set(['$']))
  }

  const downloadFile = () => {
    if (!parsed.ok || output === '') return
    const started = download('data.json', new Blob([output], { type: 'application/json;charset=utf-8' }))
    notify(started ? t('common.downloadStarted') : t('common.downloadFailed'), started ? 'success' : 'error')
  }

  const statusTone = parsed.empty ? 'neutral' : parsed.ok ? 'success' : 'error'
  const statusLabel = parsed.empty ? t('json.waiting') : parsed.ok ? t('json.valid') : t('json.invalid')

  const footer = (
    <div className="dtb-metaRow">
      <Pill tone={statusTone} dot>{statusLabel}</Pill>
      {formatError ? <Pill tone="error" dot>{t('json.formatError')}</Pill> : null}
      {stats ? (
        <>
          <span>{t('common.bytesCount', { count: stats.bytes.toLocaleString(locale) })}</span>
          <span>{t('common.nodesCount', { count: stats.nodes.toLocaleString(locale) })}</span>
          <span>{t('common.depthValue', { value: stats.depth })}</span>
        </>
      ) : null}
    </div>
  )

  let result
  if (parsed.empty) {
    result = <EmptyState icon={IconBraces} description={t('json.empty')} />
  } else if (!parsed.ok) {
    result = (
      <div className="dtb-panePad">
        <ErrorNotice title={t('json.errorTitle')}>
          {parsed.line !== null ? (
            <div className="dtb-errorLocation">{t('json.errorAt', { line: parsed.line, column: parsed.column })}</div>
          ) : null}
          <code className="dtb-errorMessage">{parsed.message}</code>
        </ErrorNotice>
      </div>
    )
  } else if (view === 'tree') {
    result = <JsonTree value={root} t={t} expanded={expanded} onToggle={toggleNode} />
  } else if (formatError) {
    result = (
      <div className="dtb-panePad">
        <ErrorNotice title={t('json.formatError')}>
          <code className="dtb-errorMessage">{formatError}</code>
        </ErrorNotice>
      </div>
    )
  } else {
    result = <JsonCode text={output} />
  }

  return (
    <>
      <ToolHeader icon={IconBraces} title={t('tool.json.title')} description={t('tool.json.desc')} />
      <Toolbar>
        <ToolbarGroup label={t('json.outputMode')}>
          <Segmented
            label={t('json.outputMode')}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'pretty', label: t('json.mode.pretty') },
              { value: 'min', label: t('json.mode.minified') },
              { value: 'escape', label: t('json.mode.escaped') },
            ]}
          />
        </ToolbarGroup>
        <ToolbarGroup>
          <span className="dtb-toolbarLabel">{t('common.indent')}</span>
          <Select
            label={t('common.indent')}
            value={indent}
            disabled={mode !== 'pretty'}
            onChange={(event) => setIndent(event.target.value)}
          >
            <option value="2">{t('common.twoSpaces')}</option>
            <option value="4">{t('common.fourSpaces')}</option>
            <option value="tab">{t('common.tab')}</option>
          </Select>
          <Checkbox checked={sortKeys} onChange={setSortKeys} label={t('common.sortKeys')} />
        </ToolbarGroup>
      </Toolbar>
      {parsed.ok && view === 'tree' ? <p className="dtb-hint dtb-toolbarHint">{t('json.treeHint')}</p> : null}
      {parsed.ok && view === 'text' && mode === 'escape' ? (
        <p className="dtb-hint dtb-toolbarHint">{t('json.escapeHint')}</p>
      ) : null}
      <div className="dtb-split">
        <Pane
          label={t('json.inputLabel')}
          footer={footer}
          actions={(
            <>
              <Button variant="ghost" size="sm" icon={IconSparkles} onClick={loadSample}>{t('common.sample')}</Button>
              <Button variant="ghost" size="sm" icon={IconTrash} disabled={input === ''} onClick={clearInput}>{t('common.clear')}</Button>
            </>
          )}
        >
          <Textarea
            className="dtb-editor dtb-editor--json"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('json.inputPlaceholder')}
            aria-label={t('json.inputLabel')}
            aria-invalid={!parsed.ok && !parsed.empty}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
          />
        </Pane>
        <Pane
          label={(
            <Segmented
              variant="tabs"
              label={t('json.view')}
              value={view}
              onChange={setView}
              options={[
                { value: 'text', label: t('common.text') },
                { value: 'tree', label: t('common.tree') },
              ]}
            />
          )}
          ariaLabel={t('json.view')}
          actions={(
            <>
              <CopyButton
                text={output}
                t={t}
                notify={notify}
                label={t('common.copy')}
                disabled={!parsed.ok || output === ''}
              />
              <Button
                variant="ghost"
                iconOnly
                icon={IconDownload}
                aria-label={t('common.download')}
                title={t('common.download')}
                disabled={!parsed.ok || output === ''}
                onClick={downloadFile}
              />
            </>
          )}
        >
          {result}
        </Pane>
      </div>
    </>
  )
}
