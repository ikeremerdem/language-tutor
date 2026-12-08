# Filos — Language Tutor: Requirements

The application helps users learn a target language from English. It is a multi-user application where each user can create one or more Language Tutors, each dedicated to a specific language. All vocabulary, quizzes, and AI interactions are between English and the tutor's configured language.

---

## 1. Authentication & Multi-User

- Users register and sign in with email and password via Supabase Auth.
- All data is scoped per user — no user can access another user's tutors or vocabulary.
- Row Level Security (RLS) is enforced at the database level.

## 2. Language Tutors

- After signing in, a user lands on the **My Tutors** page listing their tutors.
- A user can create a Language Tutor by selecting a language (currently: Greek, German, Spanish, Italian, French).
- Only one tutor per language per user is allowed (enforced by a database unique constraint).
- Entering a tutor scopes the entire app (vocabulary, quizzes, stats) to that tutor and language.
- Adding new supported languages requires adding the name to the backend config and creating a sentence structures CSV file — no other code changes required.

## 3. Vocabulary Recording

- Words can be verbs, nouns, adjectives, adverbs, prepositions, or other.
- Each entry stores: word type, English word, target language translation, a notes field, and one or more user-defined categories.
- Notes capture grammar-specific information (e.g. article and gender for nouns, conjugation type for verbs, irregularities).
- Categories are free-form lowercase tags (e.g. "travel", "food") assigned at creation time. Multiple categories can be added via a tag input (Enter or comma to commit, Backspace to remove).
- Each English word can only be added once per tutor — duplicates are rejected (but their categories can be merged, see §5 and §5a).

## 4. Word Lookup

- When adding a word, the user can look up from either direction:
  - **English → Target language**: Type an English word and click **Lookup** to auto-fill the translation, word type, and notes.
  - **Target language → English**: Type a word in the target language and click **← Lookup** to auto-fill the English translation, word type, and notes.
- The user can review and edit any auto-filled field before saving.
- If the resolved English word already exists in the vocabulary, a duplicate warning is shown.
- English meanings of verbs are always recorded as an infinitive with "to" (e.g. "to bring"), so verbs are distinguishable from nouns of the same spelling and don't collide as duplicates. This is enforced in the lookup prompts (single, reverse and Quick Word Lookup); words typed or saved by hand are never altered.
- Lookup answers come from a global word cache first (see section 12a) and only go to the LLM when the word has not been asked before.

## 5. Multiple Word Add

- The vocabulary page offers a **Multiple** mode alongside the single-word form.
- A direction toggle switches between **English** (English → target language lookup) and **[Target Language]** (target language → English lookup).
- The user can optionally enter one or more categories that will be applied to all words in the batch.
- The user pastes a list of words or phrases (one per line) into a textarea.
- The app processes them sequentially: looks each up via LLM and adds it if not already present.
  - English mode: resolves translation, word type, and notes from English.
  - Target language mode: resolves the English word, word type, and notes from the target language word.
- If a word already exists and categories were specified, those categories are merged into the existing word (not a full skip).
- Each word shows a live status: added (✓), skipped/categories updated (–), or failed (✕).
- A summary is shown at the end (X added · Y skipped · Z failed).

## 5a. Word Packages

- Word packages are stored in Supabase (`word_packages` table) with: `id`, `user_id`, `name` (unique), `description`, `category`, `words` (TEXT[]), `word_count` (cached), `is_public`, `created_at`.
- Any authenticated user can create packages. Packages default to private (`is_public = false`).
- Public packages are visible to all users. Private packages are visible only to their owner.
- Only the owner can edit or delete a package.
- The **Packages page** (`/packages`) lets users create, edit, and delete their own packages. It also shows all public packages from other users.
  - Create/Edit form: Name, Description, Category, is_public toggle, words textarea (one English word/phrase per line).
  - Delete requires confirmation.
- The vocabulary page offers an **Add Word Package** tab for importing packages into the active tutor's vocabulary.
  - Package cards show public/private and "Yours" badges.
  - A "Manage packages →" link navigates to the Packages page.
  - Selecting a package shows a preview of all words (duplicates shown as strikethrough) and the number of new words to be added.
  - Clicking "Load N words →" starts sequential LLM lookup and import. A warning banner is shown during import; navigating away is blocked via `beforeunload`.
  - When a word already exists, the package's category is merged into that word's categories instead of skipping it.
- Packages are language-agnostic — the same package works for all target languages.
- The 7 built-in packages (Common Verbs, Common Nouns, Food & Drink, Travel, Numbers & Time, Body & Health, Colors) are seeded via `POST /api/admin/packages/seed` (admin-only, idempotent).

## 6. Vocabulary List

- The vocabulary list supports sorting by:
  - **Newest first** (default) — most recently added words at the top
  - **Oldest first** — chronological order
  - **A → Z** / **Z → A** — alphabetical by English word
  - **Most asked** / **Least asked** — by times asked count
  - **Highest accuracy** / **Lowest accuracy** — by correct/asked ratio (never-asked words sort last)
  - **Highest streak** / **Lowest streak** — by current streak
- The vocabulary list supports filtering by:
  - Text search (English or target language)
  - Word type (verb, noun, adjective, etc.)
  - Status category: All words / New / Struggling / Learning / Learned (see §10)
  - User-defined category (dropdown appears when any categories exist)
- Words that have never been asked display a "New" pill instead of a count of 0.
- Pagination shows 20 words per page.
- Words can be edited inline (including categories) or deleted.
- The vocabulary table shows a Categories column with read-only teal pills in view mode and a tag input in edit mode.
- Each vocabulary row has a **Word card** button (book icon, in the Actions column, before Edit/Delete) that opens the same word details shown in the Reading screen: English translation, word type, learner notes and language-specific grammar tables. It opens as a centered dialog on desktop and a bottom sheet on mobile, and closes via ×, Escape or a click on the backdrop. The word's English meaning is passed to the lookup as context; results are cached per word while the table is open. The card content is the shared `WordCard` component, also used by the Reading screen.

## 7. Word Quiz

- The quiz setup screen offers:
  - **Translation direction** — a visual toggle button showing e.g. `English → Greek`; clicking it swaps the direction.
  - **Focus** — three pill options:
    - *Balanced*: weighted mix of all non-learned words (new and struggling words get higher weight)
    - *New words*: only words never practiced, selected uniformly at random
    - *Struggling*: only words where streak = 0 and asked at least once, weighted toward higher error rates
  - **Number of questions** — quick-pick buttons (5 / 10 / 20 / 50) plus a custom input.
- The setup screen also shows a Vocabulary Status summary (New / Struggling / Learning / Learned) and recent session history.
- When the answer is English and the word is a verb, a leading "to " is ignored on both sides, so "bring" is accepted for "to bring" and vice versa.
- After each answer, the result (correct/incorrect), the correct answer, and grammar notes are displayed.
- The result screen also shows the quizzed word's **word card** (the shared `WordCard`: translation, word type, notes, grammar tables) — below the result on phones, next to it on wide screens. It is only loaded after the answer is submitted (so it never gives the answer away) and uses the word cache; the backend returns the word's `target_word` and `english` with each word-quiz answer for this. The sentence quiz is unchanged.
- At the end of the session, a summary shows score, per-word results, and session statistics.

## 8. Sentence Quiz

- The quiz setup screen offers the same translation direction toggle and number of questions picker as the word quiz.
- The system generates simple sentences using ONLY words in the user's vocabulary, in either direction.
- The user types the translated sentence as an answer.
- Answers are checked semantically using an LLM (handling word order, accents, and equivalent synonyms).
- At the end of the session, statistics are displayed.
- Sentence structure templates are stored per language in `backend/data/<Language>/sentence_structures.csv`.

## 8a. Reading

- A "Reading" screen (in the tutor menu) lets the user paste arbitrary text (a story, song lyrics, etc.) and turn it into interactive reading material.
- The first screen has a title field, a language toggle, a text input, and a list of all previously saved reading texts.
- The user first chooses whether the entered text is in the target language or in English. English text is translated to the target language before display.
- After pressing OK, the text is saved (storing both the target-language and English versions plus the title) and immediately opened, with every word made interactive.
- The saved-texts list shows Title and Date saved columns; each row opens its text, and items can be deleted (like the vocabulary screen).
- Words are highlighted as clickable links on hover; clicking a word shows its details in a fixed panel (a sticky sidebar on the right on desktop, a bottom sheet on mobile) so the text is never obscured. The panel shows the English translation, the word type, learner notes, and language- and word-type-specific tables (e.g. verb conjugations, noun declensions with gender/article). Word info is fetched lazily and cached per word.
- A "Show/Hide English translation" button reveals the full English translation of the text below the target-language version.
- The per-language, per-word-type info templates are stored in `backend/data/<Language>/word_info_template.md`, with a generic fallback when a language has no specific template.

## 9. Dashboard

- Displays: total vocabulary count, total sessions, total questions answered, average score, best score.
- Weekly activity chart showing questions answered per day.
- Two-column panel below the chart:
  - **Left**: Words by Type breakdown table (verb, noun, adjective, etc. with counts and share %), followed by Recent session history (last 10 sessions).
  - **Right**: Vocabulary Status table (New / Struggling / Learning / Learned with counts and share %), followed by Top 10 most difficult words (lowest success rate, learned words excluded).
- A "Reset Statistics" button that clears all session history without affecting vocabulary.
- When vocabulary is empty, a call to action banner is displayed with a direct link that opens the Load Package tab on the Vocabulary page.

## 9a. Quick Word Lookup

- A **Quick Word Lookup** card sits at the top of the Dashboard (below the heading, above the stats). It works for the active tutor's language only.
- A mode selector (pills, wrapping on small screens) picks the lookup type; changing it clears the current result:
  - **English → [Language]**: the input is an English word; results are [Language] translations.
  - **[Language] → English**: the input is a word in the target language; small spelling mistakes and missing accents are tolerated and the corrected word is returned.
  - **Sounds like**: the input is a target-language word typed phonetically in Latin letters (e.g. `efharisto` → ευχαριστώ). There is no sounds-like mode for English.
- The backend (`GET /api/tutors/{id}/vocabulary/quick-lookup?q=&mode=to_target|to_english|sounds_like`) returns up to 4 candidates, most likely first. Each has `target`, `transliteration` (empty for Latin-script languages), `english`, `word_type`, `notes` and `in_vocabulary`.
- With more than one candidate, they are shown as selectable chips; the first is selected automatically. The selected candidate's **word card** (shared `WordCard` component) is loaded through the word-card path (cache → LLM), passing the candidate's English meaning so the intended sense is used. Cards already loaded in the session are reused.
- Below the card: **+ Add to vocabulary** (adds with the candidate's word type and notes and no category; the dashboard stats refresh), or an "In your vocabulary" badge if the word is already there (also shown if the add hits a duplicate).
- Candidate lists for English → target and target → English are cached in the global word cache (section 12a). Sounds-like lists are **not** cached, since the same sound is typed differently each time; the word card of the chosen candidate is cached as usual.
- The MCP `lookup_word` tool takes an optional `mode` (`to_target` default, with its original single-result response; `to_english` and `sounds_like` return the candidate list).

## 10. Streak & Word Status Categories

- Each vocabulary word tracks a `current_streak` counter (consecutive correct answers).
- A correct quiz answer increments the streak; a wrong answer resets it to 0.
- A configurable backend constant `STREAK_LEARN_THRESHOLD` (default 5) determines when a word is considered **Learned**.
- Words are classified into four status categories:
  - **New** — `times_asked = 0` (never practiced)
  - **Struggling** — `current_streak = 0` and asked at least once
  - **Learning** — `current_streak > 0` and `< STREAK_LEARN_THRESHOLD`
  - **Learned** — `current_streak ≥ STREAK_LEARN_THRESHOLD`
- Learned words are excluded from *Balanced* and *Struggling* quiz pools (with a fallback to all words if every word is learned), and never selected for *New words* focus.
- The streak is displayed as a column in the vocabulary table, with a ★ once a word is learned.
- Status category pills with icons are shown throughout the app (sparkles = New, exclamation = Struggling, trending-up = Learning, trophy = Learned).

## 13. Word Categories

- Every vocabulary word can have zero or more user-defined categories (stored as `TEXT[]` in the database).
- Categories are lowercase free-form tags assigned via a tag input component (Enter or comma to commit, Backspace to remove).
- Categories can be assigned when:
  - Adding a single word (tag input below the Notes field)
  - Adding multiple words in bulk (categories applied to all words in the batch)
  - Importing a word package (the package's `category` field is applied automatically)
- When a word already exists in the vocabulary and a category is specified (bulk or package import), the category is **merged** into the existing word's categories rather than skipping the word entirely.
- The vocabulary table shows categories as teal pills in view mode and a tag input in edit mode.
- The vocabulary list can be filtered by any category via a dropdown (shown only when categories exist).
- The `PATCH /api/tutors/{id}/vocabulary/{word_id}/categories` endpoint merges new categories into a word's existing set.

## 15. Tutor Preferences

- Each language tutor has a `preferences` JSONB column in `language_tutors` (default `{}`).
- Preferences are fetched via `GET /api/tutors/{id}/preferences` and saved via `PATCH /api/tutors/{id}/preferences`.
- The **Preferences page** (`/tutors/:tutorId/preferences`) is accessible from the main navigation.
- **Allow small errors**: When enabled, a quiz answer with a Levenshtein distance of 1 from the correct answer is recorded as correct. The result still shows the correct answer with an "Almost correct!" note. No LLM call is made for this check.
- Preferences are loaded at quiz session start and stored in the in-memory session object.

## 14. Admin

- An admin-only page is available at `/admin`, protected exclusively by the backend. The `ADMIN_EMAIL` environment variable on the server determines which account has access.
- The frontend requires only that the user is logged in to navigate to `/admin`. No admin identity is stored or exposed client-side.
- The backend `get_current_admin` dependency verifies the JWT email server-side and returns HTTP 403 if it does not match `ADMIN_EMAIL`. The frontend catches the 403 and redirects non-admin users silently to `/tutors`.
- The admin page displays a table of all registered users with columns: Email, Joined, Languages, Words, Sessions, plus a totals row.
- Data is fetched via `GET /api/admin/users`, which uses the Supabase service role auth API (`supabase.auth.admin.list_users()`) plus aggregated counts from the `language_tutors`, `vocabulary`, and `quiz_sessions` tables.
- Users are sorted by most recently registered first.

## 11. LLM Provider

- The app works with any LLM provider (OpenAI, Anthropic, Ollama, LMStudio, etc.) using LiteLLM as the abstraction layer.
- Configuration is done via environment variables: `LLM_MODEL`, `LLM_API_KEY`, `LLM_API_BASE`.

## 12a. Word Cache

- LLM dictionary answers are cached globally in the `word_cache` table (shared by all users, one entry per language + kind + key + qualifier) so the same question is never sent to the LLM twice and repeated lookups are instant.
- Five kinds of entries: `lookup` (English → target, used by single/multiple/package add and the MCP `lookup_word` tool), `reverse` (target → English), `word_info` (the word card; the qualifier is the English meaning of the word), and `cand_to_target` / `cand_to_english` (Quick Word Lookup candidate lists). Existing databases need the constraint migration noted in `supabase/schema.sql` for the two candidate kinds; without it candidate lists are simply not cached.
- Only raw LLM output is cached. Values a user edits or saves in their own vocabulary are never written to the cache; vocabulary rows stay complete, self-contained copies.
- Keys are normalized (case-folded, whitespace collapsed, trailing punctuation dropped).
- Word card order: the user's vocabulary (to learn the intended meaning; the user's own English meaning is shown on the card) → cache → LLM. In Reading, a clicked word that exists in the user's vocabulary reuses the vocabulary card; other words are cached by the word itself. On a vocabulary-based miss the LLM prompt contains only the word and its meaning, never the user's text.
- A small in-process layer sits in front of the table for instant repeat hits. Cache read/write failures are logged and never break a lookup.
- `PROMPT_VERSION` in `word_cache_service.py` invalidates all cached answers when a prompt changes (bump it; currently 2, bumped when verbs started being recorded as "to …").
- RLS is enabled on the table with no policies: only the backend (service role) can access it. Existing databases need the `word_cache` migration from `supabase/schema.sql`.

## 12. Data Storage

- All vocabulary, quiz sessions, and tutor data are stored in Supabase (PostgreSQL).
- Sentence structure templates remain file-based per language.
- Active quiz sessions are held in memory on the backend and persisted to Supabase when the session ends.
- Supabase service role key is used by the backend (bypasses RLS); the frontend uses the anon key only for authentication.
- Persona images are stored in Supabase Storage in a public bucket named `persona-images`. The bucket must be created manually in the Supabase dashboard (Storage → New bucket → name: `persona-images`, visibility: Public).
