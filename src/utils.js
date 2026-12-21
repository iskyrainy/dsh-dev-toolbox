/** Browser-side helpers for clipboard access. */

export async function copyText(text) {
  if (typeof navigator === 'undefined') return false
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    try {
      await navigator.clipboard.writeText(text)
      return true
    } catch {
      return false
    }
  }
  return false
}
