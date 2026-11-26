"""Global cache for LLM dictionary answers.

Cache-aside layers, fastest first:
  1. in-process dict (instant; the backend runs a single worker)
  2. `word_cache` table in Supabase (shared across users/restarts)
  3. the LLM (slow) — its answer is written back to both layers

Only raw LLM output is cached — never anything the user typed into their own
vocabulary. Cache failures are logged and swallowed: they must never break a lookup.
"""
import copy
import logging
from typing import Callable

from config import settings
from services import reading_service, vocabulary_service
from services.sentence_service import lookup_word, lookup_word_reverse, lookup_candidates
from services.supabase_client import supabase

log = logging.getLogger(__name__)

# Bump to ignore (and gradually overwrite) every cached answer, e.g. after changing a prompt.
PROMPT_VERSION = 2

_MEM_MAX = 5000
_mem: dict[tuple, dict] = {}

LOOKUP, REVERSE, WORD_INFO = "lookup", "reverse", "word_info"
# Quick Word Lookup candidate lists. "sounds_like" is deliberately never cached: the same sound is
# spelled differently every time, so entries would almost never be hit again.
CANDIDATES_KINDS = {"to_target": "cand_to_target", "to_english": "cand_to_english"}
MODES = ("to_target", "to_english", "sounds_like")
_WORD_TYPES = {"verb", "noun", "adjective", "adverb", "preposition", "other"}
_MAX_CANDIDATES = 4


def normalize(text: str) -> str:
    """Case-fold, collapse whitespace and drop trailing punctuation so near-identical asks share an entry."""
    return " ".join(text.casefold().split()).rstrip(".,;:!?")


def _mem_set(k: tuple, payload: dict) -> None:
    if len(_mem) >= _MEM_MAX:
        _mem.pop(next(iter(_mem)))  # evict the oldest entry
    _mem[k] = payload


def _db_get(language: str, kind: str, key: str, qualifier: str | None) -> dict | None:
    """Fetch a payload from the table. qualifier=None matches any qualifier."""
    try:
        q = (
            supabase.table("word_cache")
            .select("payload")
            .eq("language", language)
            .eq("kind", kind)
            .eq("key", key)
            .eq("prompt_version", PROMPT_VERSION)
        )
        if qualifier is not None:
            q = q.eq("qualifier", qualifier)
        rows = q.limit(1).execute().data
        return rows[0]["payload"] if rows else None
    except Exception as e:
        log.warning("word_cache read failed: %s", e)
        return None


def _db_put(language: str, kind: str, key: str, qualifier: str, payload: dict) -> None:
    try:
        supabase.table("word_cache").upsert(
            {
                "language": language,
                "kind": kind,
                "key": key,
                "qualifier": qualifier,
                "payload": payload,
                "model": settings.llm_model,
                "prompt_version": PROMPT_VERSION,
            },
            on_conflict="language,kind,key,qualifier",
        ).execute()
    except Exception as e:
        log.warning("word_cache write failed: %s", e)


def get(language: str, kind: str, key: str, qualifier: str | None = "") -> dict | None:
    """Return a cached payload or None. qualifier=None means 'any qualifier'."""
    key = normalize(key)
    qual = None if qualifier is None else normalize(qualifier)
    mk = (language, kind, key, qual)
    if mk in _mem:
        return copy.deepcopy(_mem[mk])
    payload = _db_get(language, kind, key, qual)
    if payload is not None:
        _mem_set(mk, payload)
        return copy.deepcopy(payload)
    return None


def put(language: str, kind: str, key: str, payload: dict, qualifier: str = "") -> None:
    key, qualifier = normalize(key), normalize(qualifier)
    _mem_set((language, kind, key, qualifier), copy.deepcopy(payload))
    _db_put(language, kind, key, qualifier, payload)


def get_or_compute(
    language: str,
    kind: str,
    key: str,
    compute: Callable[[], dict],
    required_field: str,
    qualifier: str = "",
) -> dict:
    """Return the cached answer, or call `compute` (the LLM), cache and return it."""
    cached = get(language, kind, key, qualifier)
    if cached is not None:
        return cached
    result = compute()
    if isinstance(result, dict) and result.get(required_field):
        put(language, kind, key, result, qualifier)
    return result


# ── Cached versions of the LLM calls ─────────────────────────

def cached_lookup_word(english: str, language: str) -> dict:
    return get_or_compute(language, LOOKUP, english, lambda: lookup_word(english, language), "target_language")


def cached_lookup_word_reverse(target_word: str, language: str) -> dict:
    return get_or_compute(language, REVERSE, target_word, lambda: lookup_word_reverse(target_word, language), "english")


def _clean_candidates(result: dict) -> dict:
    """Keep only well-formed candidates (max 4, unique targets) with a valid word_type."""
    out, seen = [], set()
    for c in (result.get("candidates") or []) if isinstance(result, dict) else []:
        if not isinstance(c, dict):
            continue
        target = str(c.get("target") or "").strip()
        english = str(c.get("english") or "").strip()
        if not target or not english or target.casefold() in seen:
            continue
        seen.add(target.casefold())
        wt = str(c.get("word_type") or "").strip().lower()
        out.append({
            "target": target,
            "transliteration": str(c.get("transliteration") or "").strip(),
            "english": english,
            "word_type": wt if wt in _WORD_TYPES else "other",
            "notes": str(c.get("notes") or "").strip(),
        })
        if len(out) >= _MAX_CANDIDATES:
            break
    return {"candidates": out}


def cached_candidates(query: str, language: str, mode: str) -> dict:
    """Quick Word Lookup candidates: {"candidates": [...]}. English->target and target->English are
    cached; sounds-like always goes to the LLM."""
    if mode not in MODES:
        raise ValueError(f"Unknown lookup mode '{mode}'")
    kind = CANDIDATES_KINDS.get(mode)
    if kind is None:
        return _clean_candidates(lookup_candidates(query, language, mode))
    cached = get(language, kind, query, "")
    if cached is not None:
        return cached
    result = _clean_candidates(lookup_candidates(query, language, mode))
    if result["candidates"]:
        put(language, kind, query, result, "")
    return result


def _find_word_info(language: str, word: str, gloss: str) -> dict | None:
    """Best cached card: same meaning, then meaning-less (Reading), then any meaning."""
    if gloss:
        hit = get(language, WORD_INFO, word, gloss)
        if hit is not None:
            return hit
    return get(language, WORD_INFO, word, "") or get(language, WORD_INFO, word, None)


def cached_word_info(tutor_id: str, language: str, word: str, context: str, english: str = "") -> dict:
    """Word card for `word`.

    Order: the user's vocabulary (to learn the intended meaning) -> cache -> LLM.
    `english` is the meaning of the word as saved in the user's vocabulary, if known; otherwise
    the vocabulary is searched for an entry with this exact Greek/target word.
    """
    gloss = english.strip()
    if not gloss:
        try:
            entry = vocabulary_service.find_by_target(tutor_id, word)
        except Exception as e:
            log.warning("vocabulary match failed: %s", e)
            entry = None
        if entry:
            gloss = entry.english

    info = _find_word_info(language, word, gloss)
    if info is None:
        # With a known meaning the prompt uses only the word + meaning (never the user's text),
        # so the cached card is valid for every user; otherwise the sentence gives the sense.
        ctx = f'"{word}" (English meaning: {gloss})' if gloss else context
        info = reading_service.word_info(word, ctx, language)
        if isinstance(info, dict) and info.get("english"):
            put(language, WORD_INFO, word, info, gloss)

    if gloss and isinstance(info, dict):
        info["english"] = gloss  # the user's own meaning wins over the cached one
    return info


def quick_lookup(tutor_id: str, language: str, query: str, mode: str) -> dict:
    """Quick Word Lookup: candidates for `query`, each flagged with `in_vocabulary`."""
    result = cached_candidates(query.strip(), language, mode)
    for c in result["candidates"]:
        try:
            c["in_vocabulary"] = vocabulary_service.find_by_target(tutor_id, c["target"]) is not None
        except Exception as e:
            log.warning("vocabulary match failed: %s", e)
            c["in_vocabulary"] = False
    return result
