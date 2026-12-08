export type WordType = 'verb' | 'noun' | 'adjective' | 'adverb' | 'preposition' | 'other'

export interface Word {
  id: string
  word_type: WordType
  english: string
  target_language: string
  notes: string
  created_at: string
  times_asked: number
  times_correct: number
  last_asked: string | null
  current_streak: number
  categories: string[]
}

export interface WordCreate {
  word_type: WordType
  english: string
  target_language: string
  notes: string
  categories: string[]
}

export interface WordLookup {
  target_language: string
  word_type: WordType
  notes: string
}

export interface WordLookupReverse {
  english: string
  word_type: WordType
  notes: string
}

export interface WordUpdate {
  word_type?: WordType
  english?: string
  target_language?: string
  notes?: string
  categories?: string[]
}

export type QuickLookupMode = 'to_target' | 'to_english' | 'sounds_like'

export interface QuickLookupCandidate {
  target: string
  transliteration: string
  english: string
  word_type: WordType
  notes: string
  in_vocabulary: boolean
}

export interface WordInfoTable {
  title: string
  headers: string[]
  rows: string[][]
}

export interface WordInfo {
  word: string
  lemma: string
  english: string
  word_type: string
  notes: string
  tables: WordInfoTable[]
}

export interface ReadingTextSummary {
  id: string
  title: string
  created_at: string
}

export interface ReadingText {
  id: string
  title: string
  target_text: string
  english_text: string
  source: 'english' | 'target'
  created_at: string
}

export type QuizType = 'word' | 'sentence' | 'conversation'
export type SourceLanguage = 'english' | 'target_language'
export type QuizFocus = 'balanced' | 'new_words' | 'struggling'

export interface QuizStartRequest {
  quiz_type: QuizType
  source_language: SourceLanguage
  num_questions: number
  focus: QuizFocus
}

export interface QuizQuestion {
  question_number: number
  total_questions: number
  prompt: string
  source_language: SourceLanguage
  quiz_type: QuizType
  word_id?: string
}

export interface QuizAnswerRequest {
  answer: string
}

export interface QuizAnswerResult {
  correct: boolean
  correct_answer: string
  your_answer: string
  notes?: string
  explanation?: string
  /** Word quiz only: used to show the word's card on the result screen. */
  target_word?: string
  english?: string
}

export interface QuizSummary {
  session_id: string
  quiz_type: QuizType
  total_questions: number
  correct_answers: number
  score_percent: number
  details: QuizDetailItem[]
}

export interface QuizDetailItem {
  prompt: string
  your_answer: string
  correct_answer: string
  correct: boolean
}

export interface DifficultWord {
  id: string
  english: string
  target_language: string
  times_asked: number
  times_correct: number
  success_percent: number
}

export interface WordStatusCounts {
  new: number
  struggling: number
  learning: number
  learned: number
}

export interface DashboardStats {
  total_words: number
  total_sessions: number
  total_questions: number
  average_score: number
  best_score: number
  word_status: WordStatusCounts
  word_type_counts: Record<string, number>
  recent_sessions: RecentSession[]
  weekly_activity: WeeklyActivity[]
  difficult_words: DifficultWord[]
}

export interface RecentSession {
  id: string
  quiz_type: QuizType
  score_percent: number
  total_questions: number
  correct_answers: number
  ended_at: string
}

export interface WeeklyActivity {
  date: string
  sessions: number
  questions: number
  avg_score: number
}

export interface WordPackageSummary {
  id: string
  user_id: string
  name: string
  description: string
  category: string
  word_count: number
  is_public: boolean
  created_at: string
}

export interface WordPackageDetail extends WordPackageSummary {
  words: string[]
}

export interface WordPackageCreate {
  name: string
  description: string
  category: string
  words: string[]
  is_public: boolean
}

export interface WordPackageUpdate {
  name?: string
  description?: string
  category?: string
  words?: string[]
  is_public?: boolean
}

export interface AdminUserStats {
  user_id: string
  email: string
  created_at: string
  language_count: number
  word_count: number
  session_count: number
}

export interface PersonaContext {
  id: string
  persona_id: string
  label: string
  created_at: string
}

export interface Persona {
  id: string
  name: string
  description: string
  persona_prompt: string
  image_url: string
  created_at: string
  contexts: PersonaContext[]
}

export interface ConversationMessage {
  id: string
  conversation_id: string
  role: 'persona' | 'user'
  content: string
  translation: string
  grammar_ok: boolean | null
  grammar_explanation: string
  grammar_corrected: string
  created_at: string
}

export interface StartConversationResponse {
  conversation_id: string
  persona_name: string
  first_message: string
  first_message_translation: string
}

export interface TutorPreferences {
  allow_small_errors: boolean
}

export interface LanguageTutor {
  id: string
  user_id: string
  language: string
  created_at: string
  preferences: TutorPreferences
}

export interface ApiKey {
  id: string
  name: string
  key_prefix: string
  created_at: string
  last_used_at: string | null
  is_active: boolean
}

export interface ApiKeyCreated {
  key: string
  api_key: ApiKey
}
