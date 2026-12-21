/** Shared controls and layout pieces for the Developer toolbox. */

import { copyText } from './utils.js'
import {
  IconAlert, IconCheck, IconChevronDown, IconCopy, IconInfo,
} from './icons.jsx'

export function Button({
  variant = 'secondary', size = 'md', icon: Icon, iconOnly = false, children,
  className = '', disabled = false, title, ...rest
}) {
  const classes = [
    'dtb-btn',
    `dtb-btn--${variant}`,
    `dtb-btn--${size}`,
    iconOnly ? 'dtb-btn--iconOnly' : '',
    className,
  ].filter(Boolean).join(' ')
  return (
    <button
      type="button"
      className={classes}
      disabled={disabled}
      title={title}
      {...rest}
    >
      {Icon ? <Icon size={size === 'sm' ? 14 : 16} /> : null}
      {!iconOnly && children ? <span className="dtb-btnLabel">{children}</span> : null}
    </button>
  )
}

export function CopyButton({
  text, t, notify, label, iconOnly = true, variant = 'ghost', size = 'md',
  disabled = false, className = '', title,
}) {
  const [copied, setCopied] = React.useState(false)
  const [version, setVersion] = React.useState(0)
  const mountedRef = React.useRef(true)

  React.useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  React.useEffect(() => {
    if (!copied) return undefined
    const timer = window.setTimeout(() => setCopied(false), 1700)
    return () => window.clearTimeout(timer)
  }, [copied, version])

  const labelText = label || t('common.copy')
  const handleClick = () => {
    void (async () => {
      const ok = await copyText(text ?? '')
      if (!mountedRef.current) return
      if (ok) {
        setCopied(true)
        setVersion((value) => value + 1)
        notify(t('common.copied'))
      } else {
        notify(t('common.copyFailed'), 'error')
      }
    })()
  }

  return (
    <Button
      variant={variant}
      size={size}
      icon={copied ? IconCheck : IconCopy}
      iconOnly={iconOnly}
      aria-label={labelText}
      title={title || labelText}
      disabled={disabled}
      className={className}
      onClick={handleClick}
    >
      {iconOnly ? null : (copied ? t('common.copiedShort') : labelText)}
    </Button>
  )
}

export function Input({ className = '', ...rest }) {
  return <input className={`dtb-input ${className}`} spellCheck={false} {...rest} />
}

export function Textarea({ className = '', ...rest }) {
  return <textarea className={`dtb-textarea ${className}`} spellCheck={false} {...rest} />
}

export function Select({ label, children, className = '', ...rest }) {
  return (
    <span className={`dtb-select ${className}`}>
      <select aria-label={label} {...rest}>
        {children}
      </select>
      <IconChevronDown size={14} />
    </span>
  )
}

export function Checkbox({ checked, onChange, label, disabled = false }) {
  return (
    <label className="dtb-check">
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{label}</span>
    </label>
  )
}

export function Segmented({
  label, value, options, onChange, variant = 'segmented', className = '',
}) {
  const classes = [
    'dtb-seg',
    variant === 'tabs' ? 'dtb-seg--tabs' : '',
    className,
  ].filter(Boolean).join(' ')
  return (
    <div className={classes} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          className="dtb-segBtn"
          aria-pressed={value === option.value}
          disabled={option.disabled}
          onClick={() => { if (!option.disabled) onChange(option.value) }}
        >
          {option.icon ? <option.icon size={14} /> : null}
          <span>{option.label}</span>
        </button>
      ))}
    </div>
  )
}

export function Pane({
  label, actions, children, footer, className = '', bodyClassName = '', ariaLabel,
}) {
  const sectionLabel = ariaLabel || (typeof label === 'string' ? label : undefined)
  return (
    <section className={`dtb-pane ${className}`} aria-label={sectionLabel}>
      <header className="dtb-paneHead">
        <div className="dtb-paneTitle">{label}</div>
        {actions ? <div className="dtb-paneActions">{actions}</div> : null}
      </header>
      <div className={`dtb-paneBody ${bodyClassName}`}>{children}</div>
      {footer ? <footer className="dtb-paneFoot">{footer}</footer> : null}
    </section>
  )
}

export function ToolHeader({ icon: Icon, title, description, actions }) {
  return (
    <div className="dtb-toolHead">
      <div className="dtb-toolIcon"><Icon size={21} /></div>
      <div className="dtb-toolHeadText">
        <h2 className="dtb-toolTitle">{title}</h2>
        <p className="dtb-toolDesc">{description}</p>
      </div>
      {actions ? <div className="dtb-toolActions">{actions}</div> : null}
    </div>
  )
}

export function Toolbar({ children }) {
  return <div className="dtb-toolbar">{children}</div>
}

export function ToolbarGroup({ label, children }) {
  return (
    <div className="dtb-toolbarGroup">
      {label ? <span className="dtb-toolbarLabel">{label}</span> : null}
      {children}
    </div>
  )
}

export function Pill({ tone = 'neutral', dot = false, children, className = '' }) {
  return (
    <span className={`dtb-pill dtb-pill--${tone} ${className}`}>
      {dot ? <span className="dtb-pillDot" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

export function ErrorNotice({ title, children, assertive = false }) {
  return (
    <div
      className="dtb-notice dtb-notice--error"
      role={assertive ? 'alert' : 'status'}
      aria-live={assertive ? 'assertive' : 'polite'}
    >
      <IconAlert size={16} />
      <div className="dtb-noticeText">
        <div className="dtb-noticeTitle">{title}</div>
        {children ? <div className="dtb-noticeBody">{children}</div> : null}
      </div>
    </div>
  )
}

export function EmptyState({ icon: Icon, title, description }) {
  return (
    <div className="dtb-empty">
      {Icon ? <div className="dtb-emptyIcon"><Icon size={20} /></div> : null}
      {title ? <div className="dtb-emptyTitle">{title}</div> : null}
      {description ? <p className="dtb-emptyText">{description}</p> : null}
    </div>
  )
}

export function Spinner({ label }) {
  return (
    <div className="dtb-spinnerRow" role="status">
      <span className="dtb-spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  )
}

export function InfoNote({ children }) {
  return (
    <p className="dtb-note">
      <IconInfo size={14} />
      <span>{children}</span>
    </p>
  )
}
