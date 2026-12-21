/** Developer toolbox page: shell, navigation, and plugin registration. */

import cssText from './styles.css'
import { en, zh } from './locales.js'
import { usePersistentState } from './hooks.js'
import JsonTool from './tools/JsonTool.jsx'
import TimestampTool from './tools/TimestampTool.jsx'
import MermaidTool from './tools/MermaidTool.jsx'
import CodecTool from './tools/CodecTool.jsx'
import HashTool from './tools/HashTool.jsx'
import UuidTool from './tools/UuidTool.jsx'
import RegexTool from './tools/RegexTool.jsx'
import DiffTool from './tools/DiffTool.jsx'
import {
  IconAlert, IconBraces, IconCheck, IconClock, IconCodec, IconDiff, IconFlow, IconHash,
  IconId, IconRegex, IconShield, IconToolbox,
} from './icons.jsx'

const NS = 'dev-toolbox'
const PANEL_ID = 'dev-toolbox'
const fallbackUseTheme = (selector) => selector({ active: { colorScheme: 'light' } })

const GROUPS = [
  { id: 'data', labelKey: 'nav.group.data' },
  { id: 'time', labelKey: 'nav.group.time' },
  { id: 'coding', labelKey: 'nav.group.coding' },
  { id: 'utility', labelKey: 'nav.group.utility' },
]

const TOOLS = [
  { id: 'json', group: 'data', icon: IconBraces, component: JsonTool, titleKey: 'tool.json.title', descKey: 'tool.json.desc' },
  { id: 'mermaid', group: 'data', icon: IconFlow, component: MermaidTool, titleKey: 'tool.mermaid.title', descKey: 'tool.mermaid.desc' },
  { id: 'timestamp', group: 'time', icon: IconClock, component: TimestampTool, titleKey: 'tool.timestamp.title', descKey: 'tool.timestamp.desc' },
  { id: 'codec', group: 'coding', icon: IconCodec, component: CodecTool, titleKey: 'tool.codec.title', descKey: 'tool.codec.desc' },
  { id: 'hash', group: 'coding', icon: IconHash, component: HashTool, titleKey: 'tool.hash.title', descKey: 'tool.hash.desc' },
  { id: 'uuid', group: 'coding', icon: IconId, component: UuidTool, titleKey: 'tool.uuid.title', descKey: 'tool.uuid.desc' },
  { id: 'regex', group: 'utility', icon: IconRegex, component: RegexTool, titleKey: 'tool.regex.title', descKey: 'tool.regex.desc' },
  { id: 'diff', group: 'utility', icon: IconDiff, component: DiffTool, titleKey: 'tool.diff.title', descKey: 'tool.diff.desc' },
]

function ToolboxSidebarIcon({ size }) {
  return <IconToolbox size={size} />
}

function ToolboxPage({ t, useTheme }) {
  const [activeId, setActiveId] = usePersistentState('activeTool', 'json')
  const [toast, setToast] = React.useState(null)
  const toastTimer = React.useRef(null)
  const downloadAnchor = React.useRef(null)
  const mountedRef = React.useRef(true)
  const themeHook = typeof useTheme === 'function' ? useTheme : fallbackUseTheme
  const colorScheme = themeHook((snapshot) => snapshot.active.colorScheme)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (toastTimer.current) window.clearTimeout(toastTimer.current)
    }
  }, [])

  const notify = React.useCallback((message, tone = 'success') => {
    if (!mountedRef.current) return
    if (toastTimer.current) window.clearTimeout(toastTimer.current)
    setToast({ message, tone })
    toastTimer.current = window.setTimeout(() => setToast(null), tone === 'error' ? 4000 : 2500)
  }, [])

  const download = React.useCallback((filename, blob) => {
    const anchor = downloadAnchor.current
    if (!anchor) return false
    let url = ''
    try {
      url = URL.createObjectURL(blob)
      anchor.href = url
      anchor.download = filename
      anchor.click()
    } catch {
      if (url) URL.revokeObjectURL(url)
      return false
    }
    window.setTimeout(() => {
      URL.revokeObjectURL(url)
      if (anchor.href === url) {
        anchor.removeAttribute('href')
        anchor.removeAttribute('download')
      }
    }, 1500)
    return true
  }, [])

  const active = TOOLS.find((tool) => tool.id === activeId) ?? TOOLS[0]
  const ActiveTool = active.component

  return (
    <div className="dtb-page" data-color-scheme={colorScheme || 'light'}>
      <style>{cssText}</style>
      <a ref={downloadAnchor} className="dtb-downloadAnchor" aria-hidden="true" tabIndex={-1} />
      <header className="dtb-hero">
        <div className="dtb-heroContent">
          <div className="dtb-brandMark" aria-hidden="true"><IconToolbox size={25} /></div>
          <div className="dtb-heroText">
            <h1 className="dtb-title">{t('header.title')}</h1>
            <p className="dtb-subtitle">{t('header.subtitle')}</p>
          </div>
          <div className="dtb-heroMeta">
            <span className="dtb-badge"><span className="dtb-badgeDot" aria-hidden="true" />{t('header.badge')}</span>
            <span className="dtb-badge dtb-badge--quiet">{t('header.tools', { count: TOOLS.length })}</span>
          </div>
        </div>
      </header>

      <div className="dtb-workspace">
        <nav className="dtb-nav" aria-label={t('nav.ariaLabel')}>
          {GROUPS.map((group) => (
            <div className="dtb-navGroup" key={group.id}>
              <div className="dtb-navGroupTitle">{t(group.labelKey)}</div>
              {TOOLS.filter((tool) => tool.group === group.id).map((tool) => {
                const Icon = tool.icon
                const selected = active.id === tool.id
                return (
                  <button
                    key={tool.id}
                    type="button"
                    className="dtb-navBtn"
                    aria-current={selected ? 'page' : undefined}
                    title={t(tool.descKey)}
                    onClick={() => setActiveId(tool.id)}
                  >
                    <span className="dtb-navIcon"><Icon size={17} /></span>
                    <span className="dtb-navLabel">{t(`nav.${tool.id}`)}</span>
                  </button>
                )
              })}
            </div>
          ))}
          <div className="dtb-navNote">
            <IconShield size={14} />
            <span>{t('nav.localNote')}</span>
          </div>
        </nav>

        <section className="dtb-panel" key={active.id} aria-label={t(active.titleKey)}>
          <div className="dtb-tool">
            <ActiveTool t={t} notify={notify} download={download} useTheme={useTheme} />
          </div>
        </section>
      </div>

      {toast ? (
        <div
          className={`dtb-toast ${toast.tone === 'error' ? 'dtb-toast--error' : ''}`}
          role={toast.tone === 'error' ? 'alert' : 'status'}
          aria-live={toast.tone === 'error' ? 'assertive' : 'polite'}
        >
          {toast.tone === 'error' ? <IconAlert size={15} /> : <IconCheck size={15} />}
          <span>{toast.message}</span>
        </div>
      ) : null}
    </div>
  )
}

export function createPlugin() {
  return {
    inject: ['slots', 'locale', 'theme'],
    apply(ctx) {
      ctx.effect(
        () => ctx.locale.register(NS, { zh, en }),
        'dev-toolbox: locale dictionaries',
      )

      ctx.slots.inject('main', () => ctx.slots.register({
        name: 'main',
        key: PANEL_ID,
        locale: NS,
      }, ToolboxPage))

      ctx.slots.inject('sidebar.panellist', () => ctx.slots.register({
        name: 'sidebar.panellist',
        id: PANEL_ID,
        order: 30,
        label: () => ctx.locale.bind(NS)('nav.label'),
      }, ToolboxSidebarIcon))
    },
  }
}
