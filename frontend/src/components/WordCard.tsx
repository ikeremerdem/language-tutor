import type { WordInfo } from '../types'

interface Props {
  /** The word as shown in the heading (the word that was clicked / looked up). */
  word: string | null
  info: WordInfo | null
  loading: boolean
  error: string | null
  /** Shown when no word is selected. */
  emptyHint?: string
  /** If provided, a close button is rendered (used on mobile / in dialogs). */
  onClose?: () => void
  /** Extra classes for the close button, e.g. `lg:hidden`. */
  closeClassName?: string
}

/** Word details: translation, word type, notes and grammar tables. */
export default function WordCard({ word, info, loading, error, emptyHint, onClose, closeClassName = '' }: Props) {
  return (
    <>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div>
          <h3 className="text-lg font-bold text-filos-primary">{word ?? 'Word details'}</h3>
          {info && info.lemma && word && info.lemma.toLocaleLowerCase() !== word.toLocaleLowerCase() && (
            <p className="text-xs text-gray-400">base form: {info.lemma}</p>
          )}
        </div>
        {word && onClose && (
          <button
            onClick={onClose}
            aria-label="Close"
            className={`text-gray-400 hover:text-gray-600 text-xl leading-none ${closeClassName}`}
          >
            ×
          </button>
        )}
      </div>

      {!word && emptyHint && <p className="text-sm text-gray-400">{emptyHint}</p>}
      {loading && <p className="text-sm text-gray-400">Loading…</p>}
      {error && <p className="text-sm text-red-500">{error}</p>}

      {info && (
        <div className="space-y-3">
          <div className="flex items-baseline gap-2 flex-wrap">
            <span className="text-base font-medium text-gray-800">{info.english}</span>
            {info.word_type && (
              <span className="text-xs uppercase tracking-wide text-filos-accent bg-filos-marble px-2 py-0.5 rounded-full">{info.word_type}</span>
            )}
          </div>

          {info.notes && <p className="text-sm text-gray-600 leading-relaxed">{info.notes}</p>}

          {info.tables?.map((table, ti) => (
            <div key={ti}>
              <h4 className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">{table.title}</h4>
              <table className="w-full text-sm border border-gray-100 rounded-lg overflow-hidden">
                {table.headers?.length > 0 && (
                  <thead>
                    <tr className="bg-filos-marble">
                      {table.headers.map((h, hi) => (
                        <th key={hi} className="text-left font-medium text-gray-600 px-2.5 py-1.5">{h}</th>
                      ))}
                    </tr>
                  </thead>
                )}
                <tbody>
                  {table.rows?.map((row, ri) => (
                    <tr key={ri} className="border-t border-gray-100">
                      {row.map((cell, ci) => (
                        <td key={ci} className="px-2.5 py-1.5 text-gray-700">{cell}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      )}
    </>
  )
}
