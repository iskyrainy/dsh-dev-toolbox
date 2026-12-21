/** Base64 and URL encoding and decoding. */

import { usePersistentState } from '../hooks.js'
import { transformCodec } from '../lib/codec-utils.js'
import {
  Button, Checkbox, CopyButton, EmptyState, ErrorNotice, Pane, Segmented, Textarea,
  Toolbar, ToolbarGroup, ToolHeader,
} from '../components.jsx'
import { IconCodec, IconSparkles, IconSwap, IconTrash } from '../icons.jsx'

const CODEC_SAMPLE = 'Hello, 开发工具箱! 🚀'

export default function CodecTool({ t, notify }) {
  const [mode, setMode] = usePersistentState('codec.mode', 'base64')
  const [direction, setDirection] = usePersistentState('codec.direction', 'encode')
  const [input, setInput] = usePersistentState('codec.input', CODEC_SAMPLE)
  const [urlSafe, setUrlSafe] = usePersistentState('codec.urlSafe', false)
  const [wholeUrl, setWholeUrl] = usePersistentState('codec.wholeUrl', false)

  const result = React.useMemo(() => {
    if (input === '') return null
    return transformCodec({ mode, direction, urlSafe, wholeUrl, input })
  }, [mode, direction, urlSafe, wholeUrl, input])

  const output = result?.ok ? result.output : ''
  const errorText = result && !result.ok
    ? (
      result.code === 'invalidUtf8' ? t('codec.error.invalidUtf8')
        : result.code === 'invalidUrl' ? t('codec.error.invalidUrl')
          : result.code === 'invalidBase64' ? t('codec.error.invalidBase64')
            : mode === 'url' ? t('codec.error.invalidUrl') : t('codec.error.invalidBase64')
    )
    : ''

  const swap = () => {
    if (!result?.ok || output === '') return
    setInput(output)
    setDirection(direction === 'encode' ? 'decode' : 'encode')
  }

  let outputContent
  if (input === '') {
    outputContent = <EmptyState icon={IconCodec} description={t('codec.empty')} />
  } else if (result && !result.ok) {
    outputContent = (
      <div className="dtb-panePad">
        <ErrorNotice title={t('codec.errorTitle')}>
          <code className="dtb-errorMessage">{errorText}</code>
        </ErrorNotice>
      </div>
    )
  } else {
    outputContent = (
      <Textarea
        className="dtb-editor dtb-editor--codec dtb-textarea--wrap"
        value={output}
        readOnly
        aria-label={t('codec.outputLabel')}
        wrap="soft"
      />
    )
  }

  return (
    <>
      <ToolHeader icon={IconCodec} title={t('tool.codec.title')} description={t('tool.codec.desc')} />
      <Toolbar>
        <ToolbarGroup label={t('codec.mode')}>
          <Segmented
            label={t('codec.mode')}
            value={mode}
            onChange={setMode}
            options={[
              { value: 'base64', label: t('codec.base64') },
              { value: 'url', label: t('codec.url') },
            ]}
          />
        </ToolbarGroup>
        <ToolbarGroup label={t('codec.operation')}>
          <Segmented
            label={t('codec.operation')}
            value={direction}
            onChange={setDirection}
            options={[
              { value: 'encode', label: t('codec.encode') },
              { value: 'decode', label: t('codec.decode') },
            ]}
          />
        </ToolbarGroup>
        <ToolbarGroup>
          {mode === 'base64'
            ? (
              <Checkbox
                checked={urlSafe}
                onChange={setUrlSafe}
                label={t('codec.urlSafe')}
                disabled={direction === 'decode'}
              />
            )
            : <Checkbox checked={wholeUrl} onChange={setWholeUrl} label={t('codec.wholeUrl')} />}
        </ToolbarGroup>
      </Toolbar>
      {mode === 'base64' && direction === 'decode' ? (
        <p className="dtb-hint dtb-toolbarHint">{t('codec.urlSafeDecodeHint')}</p>
      ) : null}
      <div className="dtb-split">
        <Pane
          label={t('codec.inputLabel')}
          footer={mode === 'base64' ? <span className="dtb-exportHint">{t('codec.note')}</span> : undefined}
          actions={(
            <>
              <Button variant="ghost" size="sm" icon={IconSparkles} onClick={() => setInput(CODEC_SAMPLE)}>{t('common.sample')}</Button>
              <Button variant="ghost" size="sm" icon={IconTrash} disabled={input === ''} onClick={() => setInput('')}>{t('common.clear')}</Button>
            </>
          )}
        >
          <Textarea
            className="dtb-editor dtb-editor--codec dtb-textarea--wrap"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={t('codec.inputPlaceholder')}
            aria-label={t('codec.inputLabel')}
            aria-invalid={Boolean(result && !result.ok)}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="soft"
          />
        </Pane>
        <Pane
          label={t('codec.outputLabel')}
          actions={(
            <>
              <Button
                variant="secondary" size="sm" icon={IconSwap}
                disabled={!result?.ok || output === '' || input === ''}
                onClick={swap}
              >
                {t('common.swap')}
              </Button>
              <CopyButton
                text={output}
                t={t}
                notify={notify}
                label={t('common.copy')}
                disabled={!result?.ok || output === ''}
              />
            </>
          )}
        >
          {outputContent}
        </Pane>
      </div>
    </>
  )
}
