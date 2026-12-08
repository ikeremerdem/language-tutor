import { useQuiz } from '../hooks/useQuiz'
import QuizSetup from '../components/QuizSetup'
import QuizCard from '../components/QuizCard'
import QuizResult from '../components/QuizResult'
import QuizWordCard from '../components/QuizWordCard'
import SessionSummary from '../components/SessionSummary'

export default function WordQuizPage() {
  const quiz = useQuiz('word')

  if (quiz.phase === 'setup') {
    return <QuizSetup title="Word Quiz" quizType="word" onStart={quiz.start} loading={quiz.loading} error={quiz.error} />
  }

  if (quiz.phase === 'question' && quiz.question) {
    return <QuizCard question={quiz.question} onAnswer={quiz.answer} onNoIdea={quiz.giveUp} loading={quiz.loading} correctCount={quiz.correctCount} wrongCount={quiz.wrongCount} />
  }

  if (quiz.phase === 'result' && quiz.result) {
    const { result } = quiz
    const resultCard = <QuizResult result={result} question={quiz.question?.prompt} onNext={quiz.next} />
    if (!result.target_word) return resultCard
    // Word card below the result on phones, next to it on wide screens.
    return (
      <div className="max-w-lg lg:max-w-4xl mx-auto flex flex-col lg:flex-row lg:items-start gap-5">
        <div className="lg:flex-1 min-w-0">{resultCard}</div>
        <div className="lg:flex-1 min-w-0">
          <QuizWordCard key={result.target_word} word={result.target_word} english={result.english ?? ''} />
        </div>
      </div>
    )
  }

  if (quiz.phase === 'summary' && quiz.summary) {
    return <SessionSummary summary={quiz.summary} onRestart={quiz.reset} />
  }

  return null
}
