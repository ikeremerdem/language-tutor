# Release Notes

### 2026-12-08
- **Word card in the word quiz** — After you answer a word quiz question, you now also see the word's full word card — meaning, word type, notes and grammar tables such as conjugations — below the result on your phone and next to it on wider screens. Learn the word properly right when you get it wrong (or right).

### 2026-11-26 (4)
- **Verbs are recorded as "to …"** — Looking up a verb now always gives its English meaning as "to bring", not "bring", so verbs are clearly told apart from nouns like "love" or "walk" and no longer get blocked as duplicates. In the word quiz, a verb answer is accepted with or without the "to". Verbs you saved earlier are not changed.

### 2026-11-26 (3)
- **Quick Word Lookup** — The Dashboard now starts with a search box for looking up any word, without adding it first. Choose English → your language, your language → English, or **Sounds like**: type a word the way it sounds (for example `efharisto`) and find the real word. You get the most likely matches, the full word card for the one you pick, and an **Add to vocabulary** button. The MCP `lookup_word` tool supports the same modes.

### 2026-11-26 (2)
- **Much faster word lookups** — Looking up a word, and opening a word card, is now near-instant for any word that has been asked before. Answers are remembered and shared, so the AI is only consulted the first time. This speeds up single, multiple and package adding, reverse lookups, and the word cards in Vocabulary and Reading.

### 2026-11-26
- **Word card in Vocabulary** — Every word in your vocabulary now has a book-icon button that opens its word card: the English meaning, word type, learner notes and grammar tables (conjugations, declensions and more), just like when you click a word in Reading. On phones the card slides up from the bottom.

### 2026-06-11
- **Reading** — A new "Reading" tab lets you paste a story, song lyrics or any text and turn it into interactive reading material. Enter the text in your target language or in English (it gets translated first), then click any word to see its English meaning plus grammar details — conjugation tables for verbs, declensions and gender for nouns, and more, tailored to your language. Word details appear in a side panel so they never cover the text, and a button reveals the full English translation whenever you want it. Give each text a title and it's saved automatically — the Reading screen lists all your saved texts by title and date, ready to reopen or delete any time.

### 2026-05-22
- **"No Idea!" button in quizzes** — A new button on word and sentence quiz questions lets you instantly reveal the correct answer when you're stuck. The question is counted as wrong.

### 2026-05-14
- **Clickable language flag** — The language flag in the top bar is now a link that takes you directly to the tutor selection page to switch languages.

### 2026-04-20 (4)
- **Language flag in top bar** — The flag of the currently active language now appears in the top bar to the left of the user icon (on both desktop and mobile).

### 2026-04-20 (3)
- **MCP: sentence practice** — Two new MCP tools let Claude run full practice sessions: `generate_sentence` creates a sentence from your vocabulary, and `check_sentence_answer` grades your translation attempt using AI — lenient with word order, synonyms, and minor spelling differences.

### 2026-04-20 (2)
- **MCP server** — The backend now exposes an MCP (Model Context Protocol) endpoint at `/mcp/sse`. Connect Claude Desktop or Claude Code to your tutor using your API key to list tutors, browse and add vocabulary, and look up word translations — all through natural language.

### 2026-04-20
- **Profile page** — A new Profile page (accessible from the user menu) lets you set your first and last name.
- **API Keys** — Generate personal API keys to call the backend programmatically from your own scripts or integrations. Keys are shown once at creation and can be revoked at any time from the Profile page. Pass your key in the `X-API-Key` request header.

### 2026-04-19
- **Redesigned login page** — The login page now opens with a full hero section explaining what Filos is and why it exists, making it clear this is a serious learning tool — not a gamified app. Includes a prominent "Try it for free" button.

### 2026-04-05
- **Conversations** — Practice your target language in realistic dialogues. Choose a persona (waiter, doctor, teacher…) and a context, then chat in your target language. The persona tries to use words from your vocabulary naturally.
- **Conversation: grammar feedback** — After each message you send, the app checks your grammar. A green ✓ means correct; an amber warning shows an explanation in English and the corrected sentence.
- **Conversation: translations** — Each persona message has a "Help!" link that reveals the English translation inline.
- **Conversation: cheat button** — Type what you want to say in English and get it translated into the target language with one click.
- **Conversation sessions** — Conversations now count as quiz sessions. Your message count, correct rate, and score appear in the Dashboard and in the Recent Conversations panel on the Conversation setup page.

### 2026-04-04 (3)
- **Mobile support** — The app now works on phone screens. Navigation collapses to a hamburger menu, the vocabulary table scrolls horizontally, filter controls wrap to multiple rows, and quiz cards fit the screen.

### 2026-04-04 (2)
- **Preferences** — Each tutor now has a Preferences page. The first preference is "Allow small errors": when on, a single wrong letter in a quiz answer is still counted as correct, and the right answer is shown so you can learn from it.

### 2026-04-04
- **Generate words with AI** — When creating or editing a package, click "Generate words from description" to let AI suggest up to 50 relevant words based on your package name, description, and category.
- **Word Packages** — Create and manage your own word packages. Mark them public to share with all users, or keep them private. Edit and delete your own packages from the new Packages page.
- **Sort vocabulary** — Sort your word list by date added, alphabetical, times asked, accuracy, or streak.
- **Reverse lookup** — Type a word in your target language and click "← Lookup" to auto-fill the translation and notes.
- **Bulk import in target language** — Switch direction in the Multiple tab to paste words in your target language instead of English.
- **Word categories** — Tag words with custom categories (e.g. "travel", "food") and filter your vocabulary by them.
- **Italian and French** — Two new languages available.
- **Streak & word status** — Words are now tracked as New, Struggling, Learning, or Learned based on your quiz performance. Learned words are removed from quiz pools.
- **Empty vocabulary prompt** — If you have no words yet, the dashboard shows a shortcut to load a package.
