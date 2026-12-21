/** Side-by-side line diff between two texts. */

import { usePersistentState } from '../hooks.js'
import { computeDiff } from '../lib/diff-utils.js'
import {
  Button, EmptyState, Pane, Pill, Textarea, Toolbar, ToolbarGroup, ToolHeader,
} from '../components.jsx'
import { IconCheck, IconDiff, IconSwap, IconTrash } from '../icons.jsx'

const OLD_SAMPLE = [
  'function greet(name) {',
  '  console.log("Hello, " + name);',
  '  return false;',
  '}',
  '',
].join('\n')

const NEW_SAMPLE = [
  'function greet(name, punctuation = "!") {',
  '  const message = `Hello, ${name}${punctuation}`;',
  '  console.log(message);',
  '  return true;',
  '}',
  '',
].join('\n')

function leftCellClass(row) {
  if (!row.left) return 'dtb-diffCell--blank'
  return row.type === 'removed' || row.type === 'changed' ? 'dtb-diffCell--removed' : ''
}

function rightCellClass(row) {
  if (!row.right) return 'dtb-diffCell--blank'
  return row.type === 'added' || row.type === 'changed' ? 'dtb-diffCell--added' : ''
}

function DiffLine({ line, sign, srLabel }) {
  return (
    <div className="dtb-diffLine">
      <span className="dtb-diffSign" aria-hidden="true">{sign}</span>
      <span className="dtb-diffNo">{line ? line.no : ''}</span>
      {srLabel ? <span className="dtb-visuallyHidden">{srLabel} </span> : null}
      <span className="dtb-diffCode">{line ? line.text : ''}</span>
    </div>
  )
}

export default function DiffTool({ t }) {
  const [oldText, setOldText] = usePersistentState('diff.old', OLD_SAMPLE)
  const [newText, setNewText] = usePersistentState('diff.new', NEW_SAMPLE)

  const diff = React.useMemo(() => computeDiff(oldText, newText), [oldText, newText])
  const bothEmpty = oldText === '' && newText === ''

  const swap = () => {
    setOldText(newText)
    setNewText(oldText)
  }

  const clear = () => {
    setOldText('')
    setNewText('')
  }

  let resultContent
  if (bothEmpty) {
    resultContent = <EmptyState icon={IconDiff} description={t('diff.empty')} />
  } else if (!diff.changed) {
    resultContent = (
      <div className="dtb-diffIdentical">
        <span className="dtb-identicalIcon"><IconCheck size={18} /></span>
        <span>{t('diff.identical')}</span>
      </div>
    )
  } else {
    resultContent = (
      <div className="dtb-diffScroll">
        <table className="dtb-diffTable" aria-label={t('diff.result')}>
          <caption className="dtb-visuallyHidden">{t('diff.result')}</caption>
          <colgroup>
            <col />
            <col />
          </colgroup>
          <thead>
            <tr>
              <th scope="col">{t('diff.original')}</th>
              <th scope="col">{t('diff.modified')}</th>
            </tr>
          </thead>
          <tbody>
            {diff.rows.map((row, index) => (
              <tr key={index}>
                <td className={`dtb-diffCell ${leftCellClass(row)}`}>
                  <DiffLine
                    line={row.left}
                    sign={row.left && (row.type === 'removed' || row.type === 'changed') ? '−' : row.left ? ' ' : ''}
                    srLabel={row.left && (row.type === 'removed' || row.type === 'changed') ? t('diff.removed') : ''}
                  />
                </td>
                <td className={`dtb-diffCell ${rightCellClass(row)}`}>
                  <DiffLine
                    line={row.right}
                    sign={row.right && (row.type === 'added' || row.type === 'changed') ? '+' : row.right ? ' ' : ''}
                    srLabel={row.right && (row.type === 'added' || row.type === 'changed') ? t('diff.added') : ''}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <>
      <ToolHeader icon={IconDiff} title={t('tool.diff.title')} description={t('tool.diff.desc')} />
      <Toolbar>
        <ToolbarGroup>
          {diff.changed ? (
            <>
              {diff.added > 0 ? <Pill tone="success" dot>{t('diff.addedCount', { count: diff.added })}</Pill> : null}
              {diff.removed > 0 ? <Pill tone="error" dot>{t('diff.removedCount', { count: diff.removed })}</Pill> : null}
            </>
          ) : (!bothEmpty ? <Pill tone="success" dot>{t('diff.identical')}</Pill> : null)}
        </ToolbarGroup>
        <ToolbarGroup>
          <Button variant="secondary" size="sm" icon={IconSwap} disabled={bothEmpty} onClick={swap}>{t('common.swap')}</Button>
          <Button variant="ghost" size="sm" icon={IconTrash} disabled={bothEmpty} onClick={clear}>{t('common.clear')}</Button>
        </ToolbarGroup>
      </Toolbar>
      <div className="dtb-diffInputs">
        <Pane label={t('diff.original')}>
          <Textarea
            className="dtb-editor dtb-editor--diff dtb-textarea--wrap"
            value={oldText}
            onChange={(event) => setOldText(event.target.value)}
            placeholder={t('diff.placeholder')}
            aria-label={t('diff.original')}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="soft"
          />
        </Pane>
        <Pane label={t('diff.modified')}>
          <Textarea
            className="dtb-editor dtb-editor--diff dtb-textarea--wrap"
            value={newText}
            onChange={(event) => setNewText(event.target.value)}
            placeholder={t('diff.placeholder')}
            aria-label={t('diff.modified')}
            autoCapitalize="off"
            autoCorrect="off"
            wrap="soft"
          />
        </Pane>
      </div>
      <Pane label={t('diff.result')} className="dtb-diffResult">
        {resultContent}
      </Pane>
    </>
  )
}
