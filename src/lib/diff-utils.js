/** Line-based text diff helpers built on jsdiff. */

import { diffArrays } from 'diff'

/** Normalize line endings and split text into lines for comparison. */
export function splitLines(text) {
  const normalized = String(text ?? '').replace(/\r\n?/g, '\n')
  return normalized === '' ? [] : normalized.split('\n')
}

/**
 * Build aligned side-by-side rows. A removed block immediately followed by an
 * added block is paired by position so modified lines sit across from each other.
 * @returns {{rows: Array, added: number, removed: number, changed: boolean}}
 */
export function computeDiff(oldText, newText) {
  const leftLines = splitLines(oldText)
  const rightLines = splitLines(newText)
  const parts = diffArrays(leftLines, rightLines)
  const rows = []
  let leftNumber = 1
  let rightNumber = 1
  let pendingRemoved = []
  let pendingAdded = []
  let added = 0
  let removed = 0

  const flush = () => {
    const size = Math.max(pendingRemoved.length, pendingAdded.length)
    for (let index = 0; index < size; index += 1) {
      const leftLine = pendingRemoved[index]
      const rightLine = pendingAdded[index]
      const left = leftLine === undefined ? null : { no: leftNumber++, text: leftLine }
      const right = rightLine === undefined ? null : { no: rightNumber++, text: rightLine }
      let type = 'same'
      if (left && right) type = 'changed'
      else if (left) type = 'removed'
      else if (right) type = 'added'
      rows.push({ left, right, type })
    }
    pendingRemoved = []
    pendingAdded = []
  }

  for (const part of parts) {
    if (part.removed) {
      pendingRemoved.push(...part.value)
      removed += part.value.length
    } else if (part.added) {
      pendingAdded.push(...part.value)
      added += part.value.length
    } else {
      flush()
      for (const line of part.value) {
        rows.push({
          left: { no: leftNumber++, text: line },
          right: { no: rightNumber++, text: line },
          type: 'same',
        })
      }
    }
  }
  flush()
  return { rows, added, removed, changed: added + removed > 0 }
}
