/** UUID v4/v7 batches, format and database binary conversion, and secure random strings. */

import { usePersistentState } from '../hooks.js'
import {
  convertUuidBinary, randomString, uuidToCompact, uuidToDashed, uuidv4, uuidv7,
} from '../lib/uuid-utils.js'
import {
  Button, Checkbox, CopyButton, ErrorNotice, InfoNote, Input, Segmented, Select, ToolHeader,
} from '../components.jsx'
import { IconId, IconSparkles } from '../icons.jsx'

const UUID_COUNTS = ['1', '5', '10', '20']
const UUID_SAMPLE = '550e8400-e29b-41d4-a716-446655440000'
const BINARY_SAMPLE = '0x550e8400e29b41d4a716446655440000'

function generateUuidBatch(version, count) {
  try {
    const amount = Number(count)
    const values = Array.from({ length: amount }, () => (version === 'v7' ? uuidv7() : uuidv4()))
    return { values, error: null }
  } catch {
    return { values: [], error: 'crypto' }
  }
}

function generateRandomResult(length, options) {
  if (!options.uppercase && !options.lowercase && !options.digits && !options.symbols) {
    return { value: '', error: 'charset' }
  }
  try {
    return { value: randomString(length, options), error: null }
  } catch {
    return { value: '', error: 'crypto' }
  }
}

function ConversionRows({ rows, t, notify }) {
  return (
    <ul className="dtb-uuidList dtb-uuidConvertList" aria-label={t('uuid.convert.result')}>
      {rows.map((row) => (
        <li className="dtb-uuidItem dtb-uuidConvertItem" key={row.key}>
          <span className="dtb-uuidConvertLabel">{row.label}</span>
          <code className="dtb-uuidValue dtb-uuidConvertValue">{row.value}</code>
          <CopyButton
            text={row.value}
            t={t}
            notify={notify}
            label={`${t('common.copy')} ${row.label}`}
            size="sm"
          />
        </li>
      ))}
    </ul>
  )
}

export default function UuidTool({ t, notify }) {
  const [version, setVersion] = usePersistentState('uuid.version', 'v4')
  const [count, setCount] = usePersistentState('uuid.count', '5')

  const [length, setLength] = usePersistentState('uuid.length', 24)
  const [uppercase, setUppercase] = usePersistentState('uuid.uppercase', true)
  const [lowercase, setLowercase] = usePersistentState('uuid.lowercase', true)
  const [digits, setDigits] = usePersistentState('uuid.digits', true)
  const [symbols, setSymbols] = usePersistentState('uuid.symbols', false)
  const [hyphenInput, setHyphenInput] = usePersistentState('uuid.hyphen.input', UUID_SAMPLE)
  const [binaryInput, setBinaryInput] = usePersistentState('uuid.binary.input', BINARY_SAMPLE)
  const lengthId = React.useId()
  const hyphenInputId = React.useId()
  const binaryInputId = React.useId()
  const binaryHintId = React.useId()

  const safeVersion = version === 'v7' ? 'v7' : 'v4'
  const safeCount = UUID_COUNTS.includes(count) ? count : '5'
  const safeLength = Math.min(128, Math.max(4, Number.isFinite(Number(length)) ? Number(length) : 24))
  const hasCharset = uppercase || lowercase || digits || symbols
  const charset = { uppercase, lowercase, digits, symbols }

  const [uuidState, setUuidState] = React.useState(() => generateUuidBatch(safeVersion, safeCount))
  const [randomState, setRandomState] = React.useState(() => generateRandomResult(safeLength, charset))

  const hyphenResult = React.useMemo(() => {
    if (hyphenInput.trim() === '') return null
    try {
      return { dashed: uuidToDashed(hyphenInput), compact: uuidToCompact(hyphenInput) }
    } catch {
      return { error: 'invalid' }
    }
  }, [hyphenInput])

  const binaryResult = React.useMemo(() => {
    if (binaryInput.trim() === '') return null
    try {
      return convertUuidBinary(binaryInput)
    } catch {
      return { error: 'invalid' }
    }
  }, [binaryInput])

  const generateUuids = (nextVersion = safeVersion, nextCount = safeCount) => {
    setUuidState(generateUuidBatch(nextVersion, nextCount))
  }

  const handleVersionChange = (next) => {
    const chosen = next === 'v7' ? 'v7' : 'v4'
    setVersion(chosen)
    generateUuids(chosen, safeCount)
  }

  const handleCountChange = (event) => {
    const chosen = UUID_COUNTS.includes(event.target.value) ? event.target.value : safeCount
    setCount(chosen)
    generateUuids(safeVersion, chosen)
  }

  const handleGenerateUuids = () => generateUuids()

  const generateRandom = (
    nextLength = safeLength,
    nextCharset = { uppercase, lowercase, digits, symbols },
  ) => {
    setRandomState(generateRandomResult(nextLength, nextCharset))
  }

  const handleLengthChange = (event) => {
    const parsed = Number(event.target.value)
    const next = Number.isFinite(parsed) ? Math.min(128, Math.max(4, parsed)) : safeLength
    setLength(next)
    generateRandom(next)
  }

  const handleCharsetChange = (key, value) => {
    const next = { ...charset, [key]: value }
    if (key === 'uppercase') setUppercase(value)
    else if (key === 'lowercase') setLowercase(value)
    else if (key === 'digits') setDigits(value)
    else if (key === 'symbols') setSymbols(value)
    generateRandom(safeLength, next)
  }

  const handleGenerateRandom = () => generateRandom()

  const uuids = uuidState.values

  return (
    <>
      <ToolHeader icon={IconId} title={t('tool.uuid.title')} description={t('tool.uuid.desc')} />
      <div className="dtb-uuidGrid">
        <div className="dtb-card">
          <div className="dtb-cardHead">
            <h3 className="dtb-cardTitle">{t('uuid.section.uuid')}</h3>
            <Button variant="primary" size="sm" icon={IconSparkles} onClick={handleGenerateUuids}>
              {t('common.generate')}
            </Button>
          </div>
          <div className="dtb-fieldStack">
            <div className="dtb-field">
              <span className="dtb-fieldLabel">{t('uuid.version')}</span>
              <Segmented
                label={t('uuid.version')}
                value={safeVersion}
                onChange={handleVersionChange}
                options={[
                  { value: 'v4', label: t('uuid.v4') },
                  { value: 'v7', label: t('uuid.v7') },
                ]}
              />
            </div>
            <div className="dtb-field">
              <div className="dtb-fieldRow">
                <span className="dtb-fieldLabel">{t('uuid.count')}</span>
                <Select label={t('uuid.count')} value={safeCount} onChange={handleCountChange}>
                  {UUID_COUNTS.map((value) => <option key={value} value={value}>{value}</option>)}
                </Select>
              </div>
            </div>
            {safeVersion === 'v7' ? <p className="dtb-hint">{t('uuid.v7Note')}</p> : null}
          </div>

          {uuidState.error ? (
            <ErrorNotice title={t('uuid.errorCrypto')} />
          ) : (
            <>
              <div className="dtb-uuidListHead">
                <span className="dtb-fieldLabel">{t('uuid.listLabel')}</span>
                <CopyButton
                  text={uuids.join('\n')}
                  t={t}
                  notify={notify}
                  label={t('common.copyAll')}
                  iconOnly={false}
                  size="sm"
                  disabled={uuids.length === 0}
                />
              </div>
              <ul className="dtb-uuidList" aria-label={t('uuid.listLabel')}>
                {uuids.map((value, index) => (
                  <li className="dtb-uuidItem" key={`${value}-${index}`}>
                    <code className="dtb-uuidValue">{value}</code>
                    <CopyButton
                      text={value}
                      t={t}
                      notify={notify}
                      label={`${t('common.copy')} UUID ${index + 1}`}
                      size="sm"
                    />
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <div className="dtb-card">
          <div className="dtb-cardHead">
            <h3 className="dtb-cardTitle">{t('uuid.section.random')}</h3>
            <Button
              variant="primary"
              size="sm"
              icon={IconSparkles}
              disabled={!hasCharset}
              onClick={handleGenerateRandom}
            >
              {t('common.generate')}
            </Button>
          </div>
          <div className="dtb-fieldStack">
            <div className="dtb-field">
              <div className="dtb-fieldRow dtb-rangeRow">
                <label className="dtb-fieldLabel" htmlFor={lengthId}>{t('uuid.randomLength')}</label>
                <input
                  id={lengthId}
                  className="dtb-range"
                  type="range"
                  min="4"
                  max="128"
                  step="1"
                  value={safeLength}
                  onChange={handleLengthChange}
                />
                <span className="dtb-rangeValue">{safeLength}</span>
              </div>
            </div>
            <div className="dtb-checkGrid">
              <Checkbox
                checked={uppercase}
                onChange={(value) => handleCharsetChange('uppercase', value)}
                label={t('uuid.uppercase')}
              />
              <Checkbox
                checked={lowercase}
                onChange={(value) => handleCharsetChange('lowercase', value)}
                label={t('uuid.lowercase')}
              />
              <Checkbox
                checked={digits}
                onChange={(value) => handleCharsetChange('digits', value)}
                label={t('uuid.digits')}
              />
              <Checkbox
                checked={symbols}
                onChange={(value) => handleCharsetChange('symbols', value)}
                label={t('uuid.symbols')}
              />
            </div>
          </div>

          {randomState.error ? (
            <ErrorNotice title={randomState.error === 'charset' ? t('uuid.noCharset') : t('uuid.errorCrypto')} />
          ) : (
            <div className="dtb-randomBox">
              <span className="dtb-randomValue">{randomState.value}</span>
              <CopyButton
                text={randomState.value}
                t={t}
                notify={notify}
                label={t('common.copy')}
                disabled={randomState.value === ''}
              />
            </div>
          )}
        </div>

        <div className="dtb-card">
          <div className="dtb-cardHead">
            <h3 className="dtb-cardTitle">{t('uuid.section.hyphen')}</h3>
            <Button
              variant="ghost"
              size="sm"
              icon={IconSparkles}
              onClick={() => setHyphenInput(UUID_SAMPLE)}
            >
              {t('common.sample')}
            </Button>
          </div>
          <div className="dtb-field">
            <label className="dtb-fieldLabel" htmlFor={hyphenInputId}>{t('uuid.convert.uuidInput')}</label>
            <Input
              id={hyphenInputId}
              className="dtb-uuidInput"
              value={hyphenInput}
              onChange={(event) => setHyphenInput(event.target.value)}
              placeholder={t('uuid.convert.uuidPlaceholder')}
              aria-label={t('uuid.convert.uuidInput')}
              autoCapitalize="off"
              autoCorrect="off"
            />
          </div>
          <div className="dtb-uuidConvertOut">
            {hyphenResult === null ? (
              <div className="dtb-inlineEmpty">{t('uuid.convert.emptyUuid')}</div>
            ) : hyphenResult.error ? (
              <ErrorNotice title={t('uuid.convert.invalidUuid')} />
            ) : (
              <ConversionRows
                rows={[
                  { key: 'dashed', label: t('uuid.convert.dashed'), value: hyphenResult.dashed },
                  { key: 'compact', label: t('uuid.convert.compact'), value: hyphenResult.compact },
                ]}
                t={t}
                notify={notify}
              />
            )}
          </div>
        </div>

        <div className="dtb-card">
          <div className="dtb-cardHead">
            <h3 className="dtb-cardTitle">{t('uuid.section.binary')}</h3>
            <Button
              variant="ghost"
              size="sm"
              icon={IconSparkles}
              onClick={() => setBinaryInput(BINARY_SAMPLE)}
            >
              {t('common.sample')}
            </Button>
          </div>
          <div className="dtb-field">
            <label className="dtb-fieldLabel" htmlFor={binaryInputId}>{t('uuid.convert.binaryInput')}</label>
            <Input
              id={binaryInputId}
              className="dtb-uuidInput"
              value={binaryInput}
              onChange={(event) => setBinaryInput(event.target.value)}
              placeholder={t('uuid.convert.binaryPlaceholder')}
              aria-label={t('uuid.convert.binaryInput')}
              aria-describedby={binaryHintId}
              autoCapitalize="off"
              autoCorrect="off"
            />
          </div>
          <p id={binaryHintId} className="dtb-hint dtb-uuidConvertHint">{t('uuid.convert.binaryHint')}</p>
          <div className="dtb-uuidConvertOut">
            {binaryResult === null ? (
              <div className="dtb-inlineEmpty">{t('uuid.convert.emptyBinary')}</div>
            ) : binaryResult.error ? (
              <ErrorNotice title={t('uuid.convert.invalidBinary')} />
            ) : (
              <ConversionRows
                rows={[
                  { key: 'uuid', label: t('uuid.convert.uuid'), value: binaryResult.uuid },
                  { key: 'binary', label: t('uuid.convert.binary'), value: binaryResult.binary },
                ]}
                t={t}
                notify={notify}
              />
            )}
          </div>
        </div>
      </div>
      <div className="dtb-uuidNote">
        <InfoNote>{t('uuid.securityNote')}</InfoNote>
      </div>
    </>
  )
}
