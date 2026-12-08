import { useEffect, useState } from 'react'
import type { WordInfo } from '../types'
import { getWordInfo } from '../api/client'
import { useTutor } from '../context/TutorContext'
import WordCard from './WordCard'

interface Props {
  /** The word in the target language. */
  word: string
  /** Its English meaning as saved in the user's vocabulary. */
  english: string
}

/**
 * Word card shown on the word quiz result screen (loaded when the result appears, never before answering).
 * Mount it with a `key` per word: it loads once on mount.
 */
export default function QuizWordCard({ word, english }: Props) {
  const { tutorId } = useTutor()
  const [info, setInfo] = useState<WordInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getWordInfo(tutorId, word, '', english)
      .then((res) => { if (!cancelled) setInfo(res) })
      .catch((e) => { if (!cancelled) setError((e as Error).message || 'Failed to load word card') })
      .finally(() => { if (!cancelled) setLoading(false) })
    return () => { cancelled = true }
  }, [tutorId, word, english])

  return (
    <div className="bg-white rounded-2xl shadow-sm p-5 sm:p-6 w-full min-w-0">
      <WordCard word={word} info={info} loading={loading} error={error} />
    </div>
  )
}
