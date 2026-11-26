import { useRef, useState } from 'react'
import type { FormEvent } from 'react'
import type { QuickLookupCandidate, QuickLookupMode, WordInfo } from '../types'
import { addWord, getWordInfo, quickLookup } from '../api/client'
import { useTutor } from '../context/TutorContext'
import WordCard from './WordCard'

interface Props {
  /** Called after a word was added to the vocabulary (so the page can refresh its stats). */
  onWordAdded?: () => void
}

/** Dashboard search box: English → target, target → English, or "sounds like", with a word card for the result. */
export default function QuickLookup({ onWordAdded }: Props) {
  const { tutorId, targetLanguage } = useTutor()
  const lang = targetLanguage || 'Target language'

  const [mode, setMode] = useState<QuickLookupMode>('to_target')
  const [query, setQuery] = useState('')
  const [searching, setSearching] = useState(false)
  const [searchError, setSearchError] = useState<string | null>(null)
  const [searched, setSearched] = useState(false)
  const [candidates, setCandidates] = useState<QuickLookupCandidate[]>([])
  const [selected, setSelected] = useState(0)

  const [info, setInfo] = useState<WordInfo | null>(null)
  const [infoLoading, setInfoLoading] = useState(false)
  const [infoError, setInfoError] = useState<string | null>(null)

  const [adding, setAdding] = useState(false)
  const [addError, setAddError] = useState<string | null>(null)

  // Guards against out-of-order responses when the user searches / selects quickly.
  const searchSeq = useRef(0)
  const infoSeq = useRef(0)
  const infoCache = useRef(new Map<string, WordInfo>())

  const modes: { id: QuickLookupMode; label: string }[] = [
    { id: 'to_target', label: `English → ${lang}` },
    { id: 'to_english', label: `${lang} → English` },
    { id: 'sounds_like', label: 'Sounds like' },
  ]

  const placeholder =
    mode === 'to_target'
      ? 'Type an English word…'
      : mode === 'to_english'
        ? `Type a ${lang} word…`
        : lang === 'Greek'
          ? 'Type it as it sounds, e.g. efharisto'
          : 'Type it as it sounds, in Latin letters'

  function reset() {
    searchSeq.current++
    infoSeq.current++
    setCandidates([])
    setSelected(0)
    setSearched(false)
    setSearchError(null)
    setInfo(null)
    setInfoError(null)
    setInfoLoading(false)
    setAddError(null)
  }

  function changeMode(next: QuickLookupMode) {
    if (next === mode) return
    setMode(next)
    reset()
  }

  async function loadCard(c: QuickLookupCandidate) {
    const seq = ++infoSeq.current
    setInfoError(null)
    setAddError(null)
    const key = `${c.target}|${c.english}`.toLocaleLowerCase()
    const cached = infoCache.current.get(key)
    if (cached) {
      setInfo(cached)
      setInfoLoading(false)
      return
    }
    setInfo(null)
    setInfoLoading(true)
    try {
      const res = await getWordInfo(tutorId, c.target, '', c.english)
      if (seq !== infoSeq.current) return
      infoCache.current.set(key, res)
      setInfo(res)
    } catch (e) {
      if (seq !== infoSeq.current) return
      setInfoError((e as Error).message || 'Failed to load word card')
    } finally {
      if (seq === infoSeq.current) setInfoLoading(false)
    }
  }

  async function handleSearch(e: FormEvent) {
    e.preventDefault()
    const q = query.trim()
    if (!q || searching) return
    const seq = ++searchSeq.current
    infoSeq.current++
    setSearching(true)
    setSearchError(null)
    setSearched(false)
    setCandidates([])
    setInfo(null)
    setInfoError(null)
    setInfoLoading(false)
    setAddError(null)
    try {
      const res = await quickLookup(tutorId, q, mode)
      if (seq !== searchSeq.current) return
      setCandidates(res.candidates)
      setSelected(0)
      setSearched(true)
      if (res.candidates.length > 0) loadCard(res.candidates[0])
    } catch (err) {
      if (seq !== searchSeq.current) return
      setSearchError((err as Error).message || 'Lookup failed')
    } finally {
      if (seq === searchSeq.current) setSearching(false)
    }
  }

  function selectCandidate(i: number) {
    setSelected(i)
    loadCard(candidates[i])
  }

  async function handleAdd() {
    const c = candidates[selected]
    if (!c || adding) return
    setAdding(true)
    setAddError(null)
    const markAdded = () =>
      setCandidates((prev) => prev.map((x, i) => (i === selected ? { ...x, in_vocabulary: true } : x)))
    try {
      await addWord(tutorId, {
        word_type: c.word_type,
        english: c.english,
        target_language: c.target,
        notes: c.notes,
        categories: [],
      })
      markAdded()
      onWordAdded?.()
    } catch (err) {
      if ((err as { status?: number }).status === 409) markAdded() // already there (same English meaning)
      else setAddError((err as Error).message || 'Failed to add word')
    } finally {
      setAdding(false)
    }
  }

  const current = candidates[selected]

  return (
    <section className="bg-white rounded-xl shadow-sm p-4 sm:p-5 mb-6">
      <h3 className="text-base font-semibold text-filos-primary mb-3 font-headline">Quick Word Lookup</h3>

      <div role="tablist" aria-label="Lookup type" className="flex flex-wrap gap-1.5 mb-3">
        {modes.map((m) => (
          <button
            key={m.id}
            role="tab"
            aria-selected={mode === m.id}
            type="button"
            onClick={() => changeMode(m.id)}
            className={`px-3 py-1.5 rounded-full text-xs sm:text-sm font-medium transition ${
              mode === m.id ? 'bg-filos-primary text-white' : 'bg-filos-marble text-gray-600 hover:bg-filos-surface'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} className="flex gap-2">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={placeholder}
          maxLength={100}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-label="Word to look up"
          className="flex-1 min-w-0 border border-gray-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-filos-primary/30"
        />
        <button
          type="submit"
          disabled={!query.trim() || searching}
          className="flex-shrink-0 bg-filos-primary text-white px-4 sm:px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-filos-primary-dark transition shadow-sm disabled:opacity-50"
        >
          {searching ? 'Looking…' : 'Look up'}
        </button>
      </form>

      {searchError && <p className="text-sm text-red-500 mt-3">{searchError}</p>}
      {searched && candidates.length === 0 && (
        <p className="text-sm text-gray-500 mt-3">
          {mode === 'sounds_like' ? 'No matching word found. Try spelling it a little differently.' : 'No matching word found.'}
        </p>
      )}

      {candidates.length > 0 && (
        <div className="mt-4">
          {candidates.length > 1 && (
            <div className="flex flex-wrap gap-2 mb-4" role="listbox" aria-label="Matches">
              {candidates.map((c, i) => (
                <button
                  key={`${c.target}-${i}`}
                  type="button"
                  role="option"
                  aria-selected={i === selected}
                  onClick={() => selectCandidate(i)}
                  className={`text-left px-3 py-2 rounded-xl border text-sm transition ${
                    i === selected
                      ? 'border-filos-primary bg-filos-primary/5'
                      : 'border-gray-200 hover:bg-filos-marble'
                  }`}
                >
                  <span className="font-medium text-gray-800">{c.target}</span>
                  <span className="block text-xs text-gray-500">{c.english}</span>
                </button>
              ))}
            </div>
          )}

          <div className="border border-gray-100 rounded-xl p-4 bg-filos-marble/40">
            {current?.transliteration && (
              <p className="text-xs text-gray-400 mb-1">pronounced: {current.transliteration}</p>
            )}
            <WordCard word={current?.target ?? null} info={info} loading={infoLoading} error={infoError} />
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-3">
            {current?.in_vocabulary ? (
              <span className="text-sm text-green-700 bg-green-50 px-3 py-1.5 rounded-full">✓ In your vocabulary</span>
            ) : (
              <button
                type="button"
                onClick={handleAdd}
                disabled={adding}
                className="bg-filos-accent text-white px-4 py-2 rounded-xl text-sm font-medium hover:opacity-90 transition shadow-sm disabled:opacity-50"
              >
                {adding ? 'Adding…' : '+ Add to vocabulary'}
              </button>
            )}
            {addError && <span className="text-sm text-red-500">{addError}</span>}
          </div>
        </div>
      )}
    </section>
  )
}
