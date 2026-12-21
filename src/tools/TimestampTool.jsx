/** Live Unix clock plus timestamp ↔ local date-time converters. */

import { usePersistentState } from '../hooks.js'
import {
  detectTimestampUnit, parseTimestamp, localDateTimeToMs, toDateTimeLocalValue,
  formatDateTime, formatRelativeTime, formatUtcOffset, formatIso, localTimeZoneName,
} from '../lib/timestamp-utils.js'
import {
  Button, CopyButton, EmptyState, ErrorNotice, Input, Segmented, ToolHeader,
  Toolbar,
} from '../components.jsx'
import { IconClock } from '../icons.jsx'

function ResultRow({ label, value, copyLabel, t, notify }) {
  return (
    <div className="dtb-resultRow">
      <span className="dtb-resultLabel">{label}</span>
      <span className="dtb-resultValue">{value}</span>
      <CopyButton
        text={value}
        t={t}
        notify={notify}
        label={copyLabel}
        size="sm"
        variant="ghost"
      />
    </div>
  )
}

export default function TimestampTool({ t, notify }) {
  const locale = t('locale.code')
  const [now, setNow] = React.useState(() => Date.now())
  const [raw, setRaw] = usePersistentState('timestamp.raw', String(Math.floor(Date.now() / 1000)))
  const [unit, setUnit] = usePersistentState('timestamp.unit', 'auto')
  const [dateValue, setDateValue] = usePersistentState('timestamp.local', toDateTimeLocalValue(new Date()))
  const rawId = React.useId()
  const dateId = React.useId()

  React.useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(timer)
  }, [])

  const parsed = React.useMemo(() => parseTimestamp(raw, unit), [raw, unit])
  const dateMs = React.useMemo(() => localDateTimeToMs(dateValue), [dateValue])
  const nowSeconds = String(Math.floor(now / 1000))
  const nowMilliseconds = String(now)
  const zoneName = localTimeZoneName()

  const useCurrentTime = () => {
    setRaw(String(Math.floor(Date.now() / 1000)))
    setUnit('auto')
  }

  const useCurrentDate = () => {
    setDateValue(toDateTimeLocalValue(new Date()))
  }

  const timestampResult = parsed.ok ? (
    <div className="dtb-resultList">
      <ResultRow label={t('timestamp.localTime')} value={formatDateTime(parsed.ms, locale, false)} copyLabel={`${t('common.copy')} · ${t('timestamp.localTime')}`} t={t} notify={notify} />
      <ResultRow label={t('timestamp.utcTime')} value={formatDateTime(parsed.ms, locale, true)} copyLabel={`${t('common.copy')} · ${t('timestamp.utcTime')}`} t={t} notify={notify} />
      <ResultRow label={t('timestamp.iso')} value={formatIso(parsed.ms)} copyLabel={`${t('common.copy')} · ${t('timestamp.iso')}`} t={t} notify={notify} />
      <ResultRow label={t('timestamp.relative')} value={formatRelativeTime(parsed.ms, now, locale)} copyLabel={`${t('common.copy')} · ${t('timestamp.relative')}`} t={t} notify={notify} />
    </div>
  ) : parsed.code === 'empty'
    ? <div className="dtb-inlineEmpty">{t('timestamp.emptyTimestamp')}</div>
    : <ErrorNotice title={t('timestamp.invalidTimestamp')} />

  const dateResult = dateValue.trim() === ''
    ? <div className="dtb-inlineEmpty">{t('timestamp.emptyDate')}</div>
    : dateMs === null
      ? <ErrorNotice title={t('timestamp.invalidDate')} />
      : (
        <div className="dtb-resultList">
          <ResultRow label={t('timestamp.secondsResult')} value={String(Math.floor(dateMs / 1000))} copyLabel={`${t('common.copy')} · ${t('timestamp.secondsResult')}`} t={t} notify={notify} />
          <ResultRow label={t('timestamp.millisecondsResult')} value={String(dateMs)} copyLabel={`${t('common.copy')} · ${t('timestamp.millisecondsResult')}`} t={t} notify={notify} />
        </div>
      )

  return (
    <>
      <ToolHeader icon={IconClock} title={t('tool.timestamp.title')} description={t('tool.timestamp.desc')} />

      <div className="dtb-nowCard">
        <div className="dtb-nowHead">
          <div className="dtb-nowLabel">
            <span className="dtb-liveDot" aria-hidden="true" />
            {t('timestamp.current')} · {t('timestamp.live')}
          </div>
          <div className="dtb-nowHuman">{formatDateTime(now, locale, false)}</div>
        </div>
        <div className="dtb-nowGrid">
          <div className="dtb-nowBlock">
            <div className="dtb-nowBlockHead">
              <span className="dtb-nowCaption">{t('common.seconds')}</span>
              <CopyButton text={nowSeconds} t={t} notify={notify} label={t('timestamp.copySeconds')} size="sm" variant="ghost" />
            </div>
            <div className="dtb-nowValue">{nowSeconds}</div>
          </div>
          <div className="dtb-nowBlock">
            <div className="dtb-nowBlockHead">
              <span className="dtb-nowCaption">{t('common.milliseconds')}</span>
              <CopyButton text={nowMilliseconds} t={t} notify={notify} label={t('timestamp.copyMilliseconds')} size="sm" variant="ghost" />
            </div>
            <div className="dtb-nowValue">{nowMilliseconds}</div>
          </div>
        </div>
      </div>

      <div className="dtb-twoCol">
        <div className="dtb-card">
          <h3 className="dtb-cardTitle">{t('timestamp.toDate')}</h3>
          <div className="dtb-fieldStack">
            <div className="dtb-field">
              <label className="dtb-fieldLabel" htmlFor={rawId}>{t('timestamp.timestampInput')}</label>
              <div className="dtb-fieldRow">
                <Input
                  id={rawId}
                  className="dtb-grow"
                  value={raw}
                  onChange={(event) => setRaw(event.target.value)}
                  placeholder={t('timestamp.timestampPlaceholder')}
                  inputMode="decimal"
                  autoCapitalize="off"
                  autoCorrect="off"
                  aria-invalid={!parsed.ok && parsed.code !== 'empty'}
                />
                <Button variant="secondary" size="sm" icon={IconClock} onClick={useCurrentTime}>{t('timestamp.useNow')}</Button>
              </div>
              <p className="dtb-hint">{t('timestamp.inputHint')}</p>
            </div>
            <div className="dtb-field">
              <span className="dtb-fieldLabel">{t('timestamp.unit')}</span>
              <Segmented
                label={t('timestamp.unit')}
                value={unit}
                onChange={setUnit}
                options={[
                  { value: 'auto', label: t('common.auto') },
                  { value: 's', label: t('common.seconds') },
                  { value: 'ms', label: t('common.milliseconds') },
                ]}
              />
              {unit === 'auto' && detectTimestampUnit(raw) ? (
                <p className="dtb-hint">{detectTimestampUnit(raw) === 'ms' ? t('common.milliseconds') : t('common.seconds')}</p>
              ) : null}
            </div>
            {timestampResult}
          </div>
        </div>

        <div className="dtb-card">
          <h3 className="dtb-cardTitle">{t('timestamp.toTimestamp')}</h3>
          <div className="dtb-fieldStack">
            <div className="dtb-field">
              <label className="dtb-fieldLabel" htmlFor={dateId}>{t('timestamp.localInput')}</label>
              <div className="dtb-fieldRow">
                <Input
                  id={dateId}
                  className="dtb-grow"
                  type="datetime-local"
                  step="1"
                  value={dateValue}
                  onChange={(event) => setDateValue(event.target.value)}
                  aria-invalid={dateValue.trim() !== '' && dateMs === null}
                />
                <Button variant="secondary" size="sm" icon={IconClock} onClick={useCurrentDate}>{t('timestamp.now')}</Button>
              </div>
              <p className="dtb-hint">{t('timestamp.dateHint')}</p>
              <div className="dtb-chipRow">
                <span className="dtb-chip">{t('timestamp.timezone')}: {zoneName}</span>
                <span className="dtb-chip">
                  {dateMs === null ? t('timestamp.currentOffset') : t('timestamp.utcOffset')}: {formatUtcOffset(dateMs ?? now)}
                </span>
              </div>
            </div>
            {dateResult}
          </div>
        </div>
      </div>
    </>
  )
}
