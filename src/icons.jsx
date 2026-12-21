/**
 * Inline icons for the toolbox page. They use currentColor so every glyph
 * follows the host theme, and they are decorative: the containing control
 * supplies the accessible name.
 */

function Svg({ size = 18, className, children }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
      focusable="false"
    >
      {children}
    </svg>
  )
}

export function IconToolbox({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M8.5 8.5V7.2a1.8 1.8 0 0 1 1.8-1.8h3.4a1.8 1.8 0 0 1 1.8 1.8v1.3" />
      <rect x="3.5" y="8.5" width="17" height="11.2" rx="2.8" />
      <path d="M8.2 12.6l2.2 1.9-2.2 1.9M12.1 16.4h3.6" />
    </Svg>
  )
}

export function IconBraces({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M9 4.5c-1.7 0-2.6.9-2.6 2.6v2c0 1.3-.7 2.1-1.9 2.9 1.2.8 1.9 1.6 1.9 2.9v2c0 1.7.9 2.6 2.6 2.6" />
      <path d="M15 4.5c1.7 0 2.6.9 2.6 2.6v2c0 1.3.7 2.1 1.9 2.9-1.2.8-1.9 1.6-1.9 2.9v2c0 1.7-.9 2.6-2.6 2.6" />
    </Svg>
  )
}

export function IconClock({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="12" cy="12" r="8.4" />
      <path d="M12 7.2V12l3.2 2" />
    </Svg>
  )
}

export function IconFlow({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <rect x="9" y="3.5" width="6" height="4.5" rx="1.4" />
      <rect x="3.5" y="16" width="6" height="4.5" rx="1.4" />
      <rect x="14.5" y="16" width="6" height="4.5" rx="1.4" />
      <path d="M12 8v3.4M6.5 16v-4.6h11V16" />
    </Svg>
  )
}

export function IconCodec({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4 8.5h14M15 5.8l2.7 2.7L15 11.2" />
      <path d="M20 15.5H6M9 12.8l-2.7 2.7L9 18.2" />
    </Svg>
  )
}

export function IconHash({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M9.6 4.5L8.2 19.5M15.8 4.5l-1.4 15M4.5 9.2h15M3.8 14.8h15" />
    </Svg>
  )
}

export function IconId({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <rect x="3.5" y="5" width="17" height="14" rx="2.6" />
      <circle cx="8.4" cy="10.1" r="1.7" />
      <path d="M5.7 16c.4-1.4 1.4-2.2 2.7-2.2s2.3.8 2.7 2.2" />
      <path d="M13.7 9.4h4M13.7 12.2h4M13.7 15h2.4" />
    </Svg>
  )
}

export function IconRegex({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="10.5" cy="10.5" r="6.4" />
      <path d="M15.2 15.2L21 21" />
      <path d="M10.5 7.8v5.4M8.2 9.1l4.6 2.8M12.8 9.1l-4.6 2.8" />
    </Svg>
  )
}

export function IconDiff({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <rect x="3.5" y="4.5" width="7" height="15" rx="1.8" />
      <rect x="13.5" y="4.5" width="7" height="15" rx="1.8" />
      <path d="M5.7 8.4h2.6M5.7 11.2h2.6M5.7 14h2.6M15.7 8.4h2.6M15.7 14h2.6" />
    </Svg>
  )
}

export function IconCopy({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <rect x="8" y="8" width="11.5" height="11.5" rx="2.2" />
      <path d="M15.5 8V6.2a1.7 1.7 0 0 0-1.7-1.7H6.2A1.7 1.7 0 0 0 4.5 6.2v7.6a1.7 1.7 0 0 0 1.7 1.7H8" />
    </Svg>
  )
}

export function IconCheck({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4.8 12.6l4.5 4.4L19.2 7.1" />
    </Svg>
  )
}

export function IconDownload({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 3.8v11.4M7.8 11.2L12 15.4l4.2-4.2M4.4 19.2h15.2" />
    </Svg>
  )
}

export function IconTrash({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4.5 7h15M9.2 7V4.9c0-.6.5-1.1 1.1-1.1h3.4c.6 0 1.1.5 1.1 1.1V7" />
      <path d="M6.5 7l.8 12.1c0 .9.8 1.6 1.7 1.6h6c.9 0 1.7-.7 1.7-1.6L17.5 7M10 11v6M14 11v6" />
    </Svg>
  )
}

export function IconSparkles({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 3.5l1.6 4.4 4.4 1.6-4.4 1.6L12 15.5l-1.6-4.4L6 9.5l4.4-1.6L12 3.5z" />
      <path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2z" />
      <path d="M5 15l.6 1.6 1.6.6-1.6.6L5 19.4l-.6-1.6-1.6-.6 1.6-.6L5 15z" />
    </Svg>
  )
}

export function IconReset({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M19.2 12a7.2 7.2 0 1 1-2.2-5.2" />
      <path d="M19.5 3.8v4.8h-4.8" />
    </Svg>
  )
}

export function IconPlus({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 5v14M5 12h14" />
    </Svg>
  )
}

export function IconMinus({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M5 12h14" />
    </Svg>
  )
}

export function IconAlert({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 3.6L21 19.2H3L12 3.6z" />
      <path d="M12 9.3v4.3M12 16.6v.1" />
    </Svg>
  )
}

export function IconInfo({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 10.8v5.4M12 7.7v.1" />
    </Svg>
  )
}

export function IconShield({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M12 3.4l7.2 2.7v5.2c0 4.3-2.8 7.6-7.2 9.3-4.4-1.7-7.2-5-7.2-9.3V6.1L12 3.4z" />
      <path d="M8.8 11.7l2.2 2.2 4.2-4.4" />
    </Svg>
  )
}

export function IconChevronRight({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M9 5.5l6.5 6.5L9 18.5" />
    </Svg>
  )
}

export function IconChevronDown({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M5.5 9L12 15.5 18.5 9" />
    </Svg>
  )
}

export function IconSwap({ size, className }) {
  return (
    <Svg size={size} className={className}>
      <path d="M4.5 8h13M14.5 5l3 3-3 3" />
      <path d="M19.5 16h-13M9.5 13l-3 3 3 3" />
    </Svg>
  )
}
