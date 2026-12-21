/** SHA digest calculator built on Web Crypto. */

import { usePersistentState } from '../hooks.js'
import { byteLength } from '../lib/json-utils.js'
import { digestHex, HASH_ALGORITHMS } from '../lib/hash-utils.js'
import {
  Button, Checkbox, CopyButton, EmptyState, ErrorNotice, Pane, Segmented, Spinner, Textarea,
  Toolbar, ToolbarGroup, ToolHeader,
} from '../components.jsx'
import { IconHash, IconSparkles, IconTrash } from '../icons.jsx'

const HASH_SAMPLE = 'The quick brown fox jumps over the lazy dog'

export default function HashTool({ t, notify }) {
  const locale = t('locale.code')
  const [algorithm, setAlgorithm] = usePersistentState('hash.algorithm', 'SHA-256')
  const [input, setInput] = usePersistentState('hash.input', HASH_SAMPLE)
  const [uppercase, setUppercase] = usePersistentState('hash.uppercase', false)
  const [digest, setDigest] = React.useState('')
  const [digestKey, setDigestKey] = React.useState('')
  const [failed, setFailed] = React.useState(false)
  const currentKey = `${algorithm}\u0000${input}`
  const pending = input !== '' && digestKey !== currentKey
  const failedCurrent = failed && digestKey === currentKey

  React.useEffect(() => {
    if (input === '') {
      setDigest('')
      setDigestKey('')
      setFailed(false)
      return undefined
    }
    let cancelled = false
    const key = `${algorithm}\u0000${input}`
    const timer = window.setTimeout(() => {
      digestHex(algorithm, input)
        .then((value) => {
          if (cancelled) return
          setDigest(value)
          setDigestKey(key)
          setFailed(false)
        })
        .catch(() => {
          if (cancelled) return
          setDigest('')
          setDigestKey(key)
          setFailed(true)
        })
    }, 140)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [algorithm, input])

  const display = uppercase ? digest.toUpperCase() : digest

  let outputContent
  if (input === '') {
    outputContent = <EmptyState icon={IconHash} description={t('hash.empty')} />
  } else if (pending) {
    outputContent = <div className="dtb-panePad"><Spinner label={t('hash.computing')} /></div>
  } else if (failedCurrent) {
    outputContent = (
      <div className="dtb-panePad">
        <ErrorNotice title={t('hash.error')} />
      </div>
    )
  } else {
    outputContent = (
      <div className="dtb-hashBox">
        <div className="dtb-hashMeta">
          <span className="dtb-chip">{algorithm}</span>
          <span>{t('common.bytesCount', { count: byteLength(input).toLocaleString(locale) })}</span>
        </div>
        <div className="dtb-hashValue">{display}</div>
      </div>
    )
  }

  return (
    <>
      <ToolHeader icon={IconHash} title={t('tool.hash.title')} description={t('tool.hash.desc')} />
      <Toolbar>
        <ToolbarGroup label={t('hash.algorithm')}>
          <Segmented
            label={t('hash.algorithm')}
            value={algorithm}
            onChange={setAlgorithm}
            options={HASH_ALGORITHMS.map((name) => ({ value: name, label: name }))}
          />
        </ToolbarGroup>
        <Checkbox checked={uppercase} onChange={setUppercase} label={t('hash.uppercase')} />
      </Toolbar>
      <div className="dtb-split">
        <Pane
          label={t('hash.input')}
          footer={<span className="dtb-exportHint">{t('hash.note')}</span>}
          actions={(
            <>
              <Button variant="ghost" size="sm" icon={IconSparkles} onClick={() => setInput(HASH_SAMPLE)}>{t('common.sample')}</Button>
              <Button variant="ghost" size="sm" icon={IconTrash} disabled={input === ''} onClick={() => setInput('')}>{t('common.clear')}</Button>
            </>
          )}
        >
          <Textarea
            className="dtb-editor dtb-editor--hash dtb-textarea--wrap"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('hash.inputPlaceholder')}
            aria-label={t('hash.input')}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="soft"
          />
        </Pane>
        <Pane
          label={t('hash.output')}
          actions={(
            <CopyButton
              text={display}
              t={t}
              notify={notify}
              label={t('common.copy')}
              disabled={input === '' || pending || failedCurrent || display === ''}
            />
          )}
        >
          {outputContent}
        </Pane>
      </div>
    </>
  )
}
