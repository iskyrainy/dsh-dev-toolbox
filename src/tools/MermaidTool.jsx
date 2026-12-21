/** Mermaid source editor with live rendering, zoom, and SVG/PNG export. */

import mermaid from 'mermaid'
import { usePersistentState } from '../hooks.js'
import { buildMermaidConfig } from '../lib/mermaid-theme.js'
import {
  Button, CopyButton, EmptyState, ErrorNotice, Pane, Pill, Select, Spinner, Textarea,
  Toolbar, ToolbarGroup, ToolHeader,
} from '../components.jsx'
import {
  IconDownload, IconFlow, IconMinus, IconPlus, IconReset, IconTrash,
} from '../icons.jsx'

let renderSerial = 0
const fallbackThemeSnapshot = { active: { colorScheme: 'light' } }
const fallbackUseTheme = (selector) => selector(fallbackThemeSnapshot)

const SAMPLES = {
  flowchart: `flowchart LR
  A[Input] --> B{Valid JSON?}
  B -->|Yes| C[Format]
  B -->|No| D[Show error]
  C --> E[Copy or download]
  D --> E
`,
  sequence: `sequenceDiagram
  actor Dev as Developer
  participant UI as Toolbox
  participant API as Service
  Dev->>UI: Open JSON tool
  UI->>UI: Parse and format
  UI-->>Dev: Show preview
  Dev->>API: GET /config
  API-->>Dev: 200 OK
`,
  class: `classDiagram
  class Tool {
    +String id
    +String title
    +run(input) Result
  }
  class JsonTool {
    +format() String
  }
  class MermaidTool {
    +render() Svg
  }
  Tool <|-- JsonTool
  Tool <|-- MermaidTool
`,
  state: `stateDiagram-v2
  [*] --> Idle
  Idle --> Rendering: source changed
  Rendering --> Ready: success
  Rendering --> Error: parse error
  Ready --> Rendering: source changed
  Error --> Rendering: retry
  Ready --> [*]
`,
  er: `erDiagram
  TOOL ||--o{ TOOL_RUN : produces
  TOOL {
    string id
    string title
  }
  TOOL_RUN {
    string id
    string status
  }
`,
  gantt: `gantt
  title Toolbox roadmap
  dateFormat YYYY-MM-DD
  section Core
  JSON formatter :done, a1, 2026-01-05, 3d
  Timestamp tools :active, a2, after a1, 2d
  section Diagrams
  Mermaid preview :b1, after a2, 4d
  Export images :b2, after b1, 2d
`,
  pie: `pie showData
  title Tools by usage
  "JSON" : 42
  "Timestamp" : 18
  "Mermaid" : 24
  "Other" : 16
`,
}

const SAMPLE_ORDER = ['flowchart', 'sequence', 'class', 'state', 'er', 'gantt', 'pie']

const STATUS_TONES = {
  idle: 'neutral',
  rendering: 'neutral',
  ready: 'success',
  error: 'error',
}

function cleanError(error) {
  let text = error && typeof error === 'object'
    ? (typeof error.message === 'string' ? error.message : String(error.str ?? error))
    : String(error)
  text = text.replace(/\u001b\[[0-9;]*m/g, '')
  text = text.replace(/<br\s*\/?>/gi, '\n').replace(/<[^>]*>/g, '')
  text = text.replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  return text.trim() || String(error)
}

function measureSvg(svg) {
  let width = 0
  let height = 0
  if (svg.viewBox && svg.viewBox.baseVal) {
    width = svg.viewBox.baseVal.width
    height = svg.viewBox.baseVal.height
  }
  if ((!width || !height) && typeof svg.getBBox === 'function') {
    try {
      const box = svg.getBBox()
      width = box.width
      height = box.height
    } catch {
      // Fall through to the rendered box.
    }
  }
  if (!width || !height) {
    const rect = svg.getBoundingClientRect()
    width = rect.width
    height = rect.height
  }
  if (!width || !height) return null
  return { width: Math.ceil(width), height: Math.ceil(height) }
}

function serializeSvg(svg) {
  const size = measureSvg(svg)
  if (!size) throw new Error('The diagram has no measurable size')
  const clone = svg.cloneNode(true)
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg')
  clone.setAttribute('xmlns:xlink', 'http://www.w3.org/1999/xlink')
  clone.setAttribute('width', String(size.width))
  clone.setAttribute('height', String(size.height))
  clone.removeAttribute('style')
  let xml = new XMLSerializer().serializeToString(clone).replace(/&nbsp;/g, '&#160;')
  if (!xml.startsWith('<?xml')) xml = `<?xml version="1.0" encoding="UTF-8"?>\n${xml}`
  return { xml, width: size.width, height: size.height }
}

export default function MermaidTool({ t, notify, useTheme, download }) {
  const [source, setSource] = usePersistentState('mermaid.source', SAMPLES.flowchart)
  const [sampleId, setSampleId] = usePersistentState('mermaid.sample', 'flowchart')
  const [zoom, setZoom] = React.useState(100)
  const [status, setStatus] = React.useState(() => (source.trim() ? 'rendering' : 'idle'))
  const [svg, setSvg] = React.useState('')
  const [error, setError] = React.useState('')
  const [pngBusy, setPngBusy] = React.useState(false)
  const previewRef = React.useRef(null)
  const probeRef = React.useRef(null)
  const queueRef = React.useRef(Promise.resolve())
  const seqRef = React.useRef(0)
  const mountedRef = React.useRef(true)
  const themeHook = typeof useTheme === 'function' ? useTheme : fallbackUseTheme
  const activeTheme = themeHook((snapshot) => snapshot.active)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      seqRef.current += 1
    }
  }, [])

  React.useEffect(() => {
    const sequence = ++seqRef.current
    const code = source
    if (code.trim() === '') {
      setStatus('idle')
      setSvg('')
      setError('')
      return undefined
    }
    setStatus('rendering')
    setError('')

    const timer = window.setTimeout(() => {
      const preview = previewRef.current
      if (!preview) return
      const styles = window.getComputedStyle(preview)
      const probe = probeRef.current
      const token = (name) => {
        const raw = styles.getPropertyValue(name).trim()
        if (!raw || !probe) return raw
        probe.style.color = raw
        return window.getComputedStyle(probe).color || raw
      }
      const tokens = {
        bgBase: token('--dsw-alias-bg-base'),
        labelPrimary: token('--dsw-alias-label-primary'),
        labelSecondary: token('--dsw-alias-label-secondary'),
        brandPrimary: token('--dsw-alias-brand-primary'),
        borderL2: token('--dsw-alias-border-l2'),
        success: token('--dsw-alias-state-success-primary'),
        warn: token('--dsw-alias-state-warn-primary'),
        error: token('--dsw-alias-state-error-primary'),
        idle: token('--dsw-alias-state-idle-primary'),
      }
      if (probe) probe.style.removeProperty('color')
      const config = buildMermaidConfig({
        colorScheme: activeTheme?.colorScheme || 'light',
        tokens,
        fontFamily: styles.fontFamily || 'system-ui, sans-serif',
      })

      queueRef.current = queueRef.current.catch(() => {}).then(async () => {
        if (!mountedRef.current || sequence !== seqRef.current) return
        try {
          mermaid.initialize(config)
          await mermaid.parse(code)
          const id = `dshToolboxMermaid${++renderSerial}`
          const result = await mermaid.render(id, code)
          if (!mountedRef.current || sequence !== seqRef.current) return
          if (typeof result?.svg !== 'string') throw new Error('Mermaid returned no SVG')
          setSvg(result.svg)
          setError('')
          setStatus('ready')
        } catch (caught) {
          if (!mountedRef.current || sequence !== seqRef.current) return
          setSvg('')
          setError(cleanError(caught))
          setStatus('error')
        }
      })
    }, 180)

    return () => window.clearTimeout(timer)
  }, [source, activeTheme])

  const updateSource = (next) => {
    setSource(next)
    if (sampleId !== 'custom') setSampleId('custom')
  }

  const chooseSample = (event) => {
    const next = event.target.value
    if (!SAMPLES[next]) return
    setSampleId(next)
    setSource(SAMPLES[next])
    setZoom(100)
  }

  const setZoomClamped = (next) => setZoom(Math.min(200, Math.max(50, next)))

  const svgElement = () => previewRef.current?.querySelector('svg') || null
  const canExport = status === 'ready' && svg !== ''

  const exportSvg = () => {
    const element = svgElement()
    if (!element) return
    try {
      const { xml } = serializeSvg(element)
      const started = download('diagram.svg', new Blob([xml], { type: 'image/svg+xml;charset=utf-8' }))
      notify(started ? t('common.downloadStarted') : t('common.downloadFailed'), started ? 'success' : 'error')
    } catch (caught) {
      const detail = caught instanceof Error && caught.message ? `: ${caught.message}` : ''
      notify(`${t('mermaid.exportSvgFailed')}${detail}`, 'error')
    }
  }

  const exportPng = async () => {
    const element = svgElement()
    if (!element) return
    setPngBusy(true)
    let objectUrl = ''
    try {
      const { xml, width, height } = serializeSvg(element)
      const padding = 24
      const scale = Math.min(2, 4096 / (Math.max(width, height) + padding * 2))
      const image = new Image()
      image.decoding = 'async'
      const blob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' })
      objectUrl = URL.createObjectURL(blob)
      await new Promise((resolve, reject) => {
        image.onload = resolve
        image.onerror = () => reject(new Error('The SVG could not be loaded'))
        image.src = objectUrl
      })
      if (!mountedRef.current) return

      const canvas = document.createElement('canvas')
      canvas.width = Math.ceil((width + padding * 2) * scale)
      canvas.height = Math.ceil((height + padding * 2) * scale)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('Canvas is unavailable')
      const preview = previewRef.current
      const computed = preview ? window.getComputedStyle(preview) : null
      const rawBackground = computed?.backgroundColor || ''
      const tokenBackground = computed?.getPropertyValue('--dsw-alias-bg-base').trim() || ''
      const background = rawBackground && rawBackground !== 'rgba(0, 0, 0, 0)' && rawBackground !== 'transparent'
        ? rawBackground
        : (tokenBackground || 'rgb(255, 255, 255)')
      context.fillStyle = background
      context.fillRect(0, 0, canvas.width, canvas.height)
      context.drawImage(image, padding * scale, padding * scale, width * scale, height * scale)
      const png = await new Promise((resolve, reject) => {
        canvas.toBlob((value) => {
          if (value) resolve(value)
          else reject(new Error('PNG encoding failed'))
        }, 'image/png')
      })
      if (!mountedRef.current) return
      const started = download('diagram.png', png)
      notify(started ? t('common.downloadStarted') : t('common.downloadFailed'), started ? 'success' : 'error')
    } catch (caught) {
      const detail = caught instanceof Error && caught.message ? `: ${caught.message}` : ''
      notify(`${t('mermaid.exportPngFailed')}${detail}`, 'error')
    } finally {
      if (objectUrl) URL.revokeObjectURL(objectUrl)
      if (mountedRef.current) setPngBusy(false)
    }
  }

  const statusTone = STATUS_TONES[status] || 'neutral'
  const statusLabel = t(`mermaid.status.${status}`)
  const showGraph = svg !== '' && status !== 'error' && status !== 'idle'
  const selectedSample = sampleId === 'custom' || SAMPLES[sampleId] !== source ? 'custom' : sampleId

  return (
    <>
      <ToolHeader icon={IconFlow} title={t('tool.mermaid.title')} description={t('tool.mermaid.desc')} />
      <Toolbar>
        <ToolbarGroup label={t('mermaid.sample')}>
          <Select label={t('mermaid.sample')} value={selectedSample} onChange={chooseSample}>
            <option value="custom" disabled>{t('mermaid.sample.custom')}</option>
            {SAMPLE_ORDER.map((id) => (
              <option key={id} value={id}>{t(`mermaid.sample.${id}`)}</option>
            ))}
          </Select>
        </ToolbarGroup>
        <Pill tone={statusTone} dot>{statusLabel}</Pill>
      </Toolbar>
      <div className="dtb-mermaidSplit">
        <Pane
          label={t('mermaid.source')}
          actions={(
            <>
              <CopyButton text={source} t={t} notify={notify} label={t('common.copy')} disabled={source === ''} />
              <Button variant="ghost" size="sm" icon={IconTrash} disabled={source === ''} onClick={() => updateSource('')}>{t('common.clear')}</Button>
            </>
          )}
        >
          <Textarea
            className="dtb-editor dtb-editor--mermaid"
            value={source}
            onChange={(event) => updateSource(event.target.value)}
            placeholder={t('mermaid.sourcePlaceholder')}
            aria-label={t('mermaid.source')}
            aria-invalid={status === 'error'}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="off"
          />
        </Pane>

        <Pane
          label={t('mermaid.preview')}
          actions={(
            <>
              <div className="dtb-zoomGroup" role="group" aria-label={t('mermaid.zoom')}>
                <Button
                  variant="ghost" size="sm" iconOnly icon={IconMinus}
                  aria-label={t('mermaid.zoomOut')} title={t('mermaid.zoomOut')}
                  disabled={!svg || zoom <= 50}
                  onClick={() => setZoomClamped(zoom - 10)}
                />
                <span className="dtb-zoomValue">{zoom}%</span>
                <Button
                  variant="ghost" size="sm" iconOnly icon={IconPlus}
                  aria-label={t('mermaid.zoomIn')} title={t('mermaid.zoomIn')}
                  disabled={!svg || zoom >= 200}
                  onClick={() => setZoomClamped(zoom + 10)}
                />
                <Button
                  variant="ghost" size="sm" iconOnly icon={IconReset}
                  aria-label={t('mermaid.zoomReset')} title={t('mermaid.zoomReset')}
                  disabled={!svg || zoom === 100}
                  onClick={() => setZoom(100)}
                />
              </div>
              <Button
                variant="secondary" size="sm" icon={IconDownload}
                disabled={!canExport}
                onClick={exportSvg}
              >
                {t('mermaid.exportSvg')}
              </Button>
              <Button
                variant="secondary" size="sm" icon={IconDownload}
                disabled={!canExport || pngBusy}
                onClick={exportPng}
              >
                {pngBusy ? t('mermaid.exportingPng') : t('mermaid.exportPng')}
              </Button>
            </>
          )}
          footer={<span className="dtb-exportHint">{t('mermaid.exportHint')}</span>}
        >
          <div className="dtb-mermaidPreviewBody" ref={previewRef} aria-busy={status === 'rendering'}>
            <span ref={probeRef} className="dtb-colorProbe" aria-hidden="true" />
            {status === 'idle' ? (
              <EmptyState icon={IconFlow} description={t('mermaid.empty')} />
            ) : null}
            {status === 'error' ? (
              <div className="dtb-previewPad">
                <ErrorNotice title={t('mermaid.error')}>
                  <code className="dtb-errorMessage">{error}</code>
                </ErrorNotice>
              </div>
            ) : null}
            {showGraph ? (
              <div
                className="dtb-mermaidCanvas"
                style={{ justifyContent: zoom > 100 ? 'flex-start' : 'center' }}
              >
                <div
                  className="dtb-mermaidGraph"
                  role="img"
                  aria-label={t('mermaid.previewA11y')}
                  style={{ width: `${zoom}%` }}
                  dangerouslySetInnerHTML={{ __html: svg }}
                />
              </div>
            ) : null}
            {status === 'rendering' && !svg ? (
              <div className="dtb-previewCenter"><Spinner label={t('mermaid.rendering')} /></div>
            ) : null}
            {status === 'rendering' && svg ? (
              <span className="dtb-renderBadge">{t('mermaid.rendering')}</span>
            ) : null}
          </div>
        </Pane>
      </div>
    </>
  )
}
