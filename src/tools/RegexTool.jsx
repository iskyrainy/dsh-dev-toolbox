/** Live JavaScript regular-expression testing with match highlighting. */

import { usePersistentState } from '../hooks.js'
import { collectMatches, highlightSegments } from '../lib/regex-utils.js'
import {
  Button, EmptyState, ErrorNotice, Pane, Textarea, ToolHeader,
} from '../components.jsx'
import { IconInfo, IconRegex, IconSparkles, IconTrash } from '../icons.jsx'

const DEFAULT_PATTERN = '[\\w.+-]+@[\\w-]+\\.[\\w.]+'
const DEFAULT_FLAGS = 'g'
const DEFAULT_TEXT = 'Contact support@example.com or sales@example.org.\nVisit https://docs.example.com for details.'
const FLAGS = ['g', 'i', 'm', 's', 'u']

export default function RegexTool({ t }) {
  const [pattern, setPattern] = usePersistentState('regex.pattern', DEFAULT_PATTERN)
  const [flags, setFlags] = usePersistentState('regex.flags', DEFAULT_FLAGS)
  const [text, setText] = usePersistentState('regex.text', DEFAULT_TEXT)

  const hasPattern = pattern !== ''
  const result = React.useMemo(
    () => (hasPattern ? collectMatches(pattern, flags, text) : { ok: true, matches: [], truncated: false, global: true }),
    [hasPattern, pattern, flags, text],
  )
  const count = result.ok ? result.matches.length : 0
  const fieldInvalid = hasPattern && !result.ok

  const toggleFlag = (flag) => {
    setFlags((previous) => {
      const set = new Set(String(previous).split(''))
      if (set.has(flag)) set.delete(flag)
      else set.add(flag)
      return FLAGS.filter((candidate) => set.has(candidate)).join('')
    })
  }

  const resetSample = () => {
    setPattern(DEFAULT_PATTERN)
    setFlags(DEFAULT_FLAGS)
    setText(DEFAULT_TEXT)
  }

  let previewContent
  if (!hasPattern) {
    previewContent = <EmptyState icon={IconRegex} description={t('regex.empty')} />
  } else if (!result.ok) {
    previewContent = (
      <div className="dtb-panePad">
        <ErrorNotice title={t('regex.invalid')}>
          <code className="dtb-errorMessage">{result.message}</code>
        </ErrorNotice>
      </div>
    )
  } else {
    const segments = highlightSegments(text, result.matches)
    previewContent = (
      <div className="dtb-regexPaneBody">
        {result.matches.length === 0 ? (
          <div className="dtb-regexNoMatch"><IconInfo size={14} /><span>{t('regex.noMatch')}</span></div>
        ) : null}
        <div className="dtb-regexPreview">
          {segments.map((segment, index) => {
            if (!segment.match) return <React.Fragment key={index}>{segment.text}</React.Fragment>
            if (segment.zero) return <span key={index} className="dtb-regexZero" aria-hidden="true" />
            return <mark key={index} className="dtb-regexMark">{segment.text}</mark>
          })}
        </div>
        {result.matches.length > 0 ? (
          <div className="dtb-matchList">
            <div className="dtb-matchHead">
              <span>{t('regex.matchList')}</span>
              {result.truncated ? <span className="dtb-matchHint">{t('regex.truncated')}</span> : null}
            </div>
            {result.matches.map((match, index) => (
              <div className="dtb-matchRow" key={`${match.index}-${index}`}>
                <span className="dtb-matchIndex">{index + 1}</span>
                <code className="dtb-matchValue">{match.value === '' ? t('regex.zeroWidth') : match.value}</code>
                <span className="dtb-matchPos">{t('regex.positionAt', { position: match.index })}</span>
                {match.groups.some((group) => group !== undefined) ? (
                  <span className="dtb-matchGroups">
                    {t('regex.groups')}: {match.groups.map((group) => (group === undefined ? '—' : group)).join(', ')}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    )
  }

  return (
    <>
      <ToolHeader icon={IconRegex} title={t('tool.regex.title')} description={t('tool.regex.desc')} />
      <div className="dtb-patternCard">
        <div className="dtb-patternHead">
          <span className="dtb-fieldLabel">{t('regex.pattern')}</span>
          <div className="dtb-flagGroup" role="group" aria-label={t('regex.flags')}>
            <span className="dtb-flagsLabel">{t('regex.flags')}</span>
            {FLAGS.map((flag) => (
              <button
                key={flag}
                type="button"
                className="dtb-flagBtn"
                aria-pressed={flags.includes(flag)}
                aria-label={t(`regex.flag.${flag}`)}
                title={t(`regex.flag.${flag}`)}
                onClick={() => toggleFlag(flag)}
              >
                {flag}
              </button>
            ))}
          </div>
        </div>
        <div className={`dtb-regexField ${fieldInvalid ? 'dtb-regexField--invalid' : ''}`}>
          <span className="dtb-regexDelimiter" aria-hidden="true">/</span>
          <input
            type="text"
            className="dtb-regexInput"
            value={pattern}
            onChange={(event) => setPattern(event.target.value)}
            placeholder={t('regex.patternPlaceholder')}
            aria-label={t('regex.pattern')}
            aria-invalid={fieldInvalid}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
          />
          <span className="dtb-regexDelimiter" aria-hidden="true">/{flags}</span>
        </div>
        <p className="dtb-hint">{t('regex.hint')}</p>
      </div>
      <div className="dtb-split">
        <Pane
          label={t('regex.text')}
          actions={(
            <>
              <Button variant="ghost" size="sm" icon={IconSparkles} onClick={resetSample}>{t('common.sample')}</Button>
              <Button variant="ghost" size="sm" icon={IconTrash} disabled={text === ''} onClick={() => setText('')}>{t('common.clear')}</Button>
            </>
          )}
          ariaLabel={t('regex.matches')}
        >
          <Textarea
            className="dtb-editor dtb-editor--regex dtb-textarea--wrap"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t('regex.textPlaceholder')}
            aria-label={t('regex.text')}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="soft"
          />
        </Pane>
        <Pane
          label={(
            <>
              {t('regex.matches')}
              {hasPattern && result.ok ? (
                <span className="dtb-paneBadge">
                  {result.truncated ? t('regex.countTruncated', { count }) : t('regex.count', { count })}
                </span>
              ) : null}
            </>
          )}
        >
          {previewContent}
        </Pane>
      </div>
    </>
  )
}
