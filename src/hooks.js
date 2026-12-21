/**
 * Small React helpers shared by the toolbox pages. React is supplied by the
 * Client module table and is in scope inside the bundled client factory.
 */

const STORAGE_PREFIX = 'dsh-dev-toolbox:v1:'

/** Keep a stored value only when its shape matches the tool's initial value. */
export function isCompatibleStoredValue(value, initialValue) {
  if (initialValue === null) return value === null
  if (Array.isArray(initialValue)) return Array.isArray(value)
  if (typeof initialValue === 'object') {
    return value !== null && typeof value === 'object' && !Array.isArray(value)
  }
  return typeof value === typeof initialValue
}

/**
 * State that survives switching tools and reloading the page. Storage errors
 * (private mode, quota) deliberately degrade to ordinary in-memory state.
 * Writes settle after a short pause and flush when the tool unmounts, so large
 * editors do not hit synchronous storage on every keystroke.
 */
export function usePersistentState(key, initialValue) {
  const storageKey = `${STORAGE_PREFIX}${key}`
  const valueRef = React.useRef(null)
  const [value, setValue] = React.useState(() => {
    if (typeof window === 'undefined') return initialValue
    try {
      const raw = window.localStorage.getItem(storageKey)
      if (raw === null) return initialValue
      const parsed = JSON.parse(raw)
      return isCompatibleStoredValue(parsed, initialValue) ? parsed : initialValue
    } catch {
      return initialValue
    }
  })
  valueRef.current = value

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(valueRef.current))
      } catch {
        // Storage is a convenience, not a requirement.
      }
    }, 160)
    return () => window.clearTimeout(timer)
  }, [storageKey, value])

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined
    const flush = () => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(valueRef.current))
      } catch {
        // Storage is a convenience, not a requirement.
      }
    }
    window.addEventListener('pagehide', flush)
    return () => {
      window.removeEventListener('pagehide', flush)
      flush()
    }
  }, [storageKey])

  return [value, setValue]
}
