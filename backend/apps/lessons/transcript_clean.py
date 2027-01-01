"""Clean and group draft ASR lesson transcripts (pure stdlib, safe to run without Django/DB).

Fixes Whisper chunk artefacts:
- Embedded ASR tokens (<|12.50|>, <|endoftext|>), VTT ranges ("[1.20 --> 4.00]"), timestamp clocks,
  and raw segment JSON objects accidentally written into transcript text.
- Runs of single spaced/hyphenated letters ("s o m a", "t-a-r-i-f-a") and hallucination word loops.
- Cross-segment overlaps between adjacent chunks and 2-second fragment-per-line reading.

Exports cleaned prose paragraphs via `clean_transcript_payload()` while keeping real start seconds
on segments so learners can still seek the lesson audio by tapping a paragraph timestamp.
"""
from __future__ import annotations

import json
import re
from typing import Any

_SPECIAL_TOKEN_RE = re.compile(r"<\|[^<>]{0,40}\|>")
_RANGE_RE = re.compile(
    r"[\[\(]?\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}(?:[.:]\d{1,3})?\s*(?:-->|->|→|–)\s*(?:\d{1,3}[:.])?\d{1,3}[.:]\d{1,3}(?:[.:]\d{1,3})?\s*[\]\)]?",
    re.IGNORECASE,
)
_CLOCK_TS_RE = re.compile(r"(?<![\d:])00:\d{2}(?:\.\d{1,3})?(?!\d)|(?<![\d:])\d{1,3}:\d{2}\.\d{1,3}(?!\d)")
_BRACKET_SEC_RE = re.compile(r"[\[{(]\s*\d{1,4}\.\d{1,4}\s*[\])}]")
_EMPTY_BRACKET_RE = re.compile(r"[\[{(]\s*[\])}]")
_NOTE_GLYPH_RE = re.compile(r"[\u2669\u266b-\u266f♪]")
_JSON_SEG_RE = re.compile(r"\{[^{}]*?['\"](?:start|end)['\"][^{}]*?\}")
_JSON_TEXT_FIELD_RE = re.compile(r'"text"\s*:\s*"((?:[^"\\]|\\.)*)"')
_SINGLE_LETTERS_ONLY_RE = re.compile(r"(?<!\S)((?:[A-Za-z](?:(?:\s+)|(?:\s*-\s*))){2,}[A-Za-z])(?!\S)")
_WORD_EDGE_RE = re.compile(r"^\W+|\W+$", re.UNICODE)
_SENTENCE_SPLIT_RE = re.compile(r"(?<=[.!?؟…])\s+")
_PUNCT_AT_END = (".", "!", "?", "؟", "…")


def _norm(token: str) -> str:
    return _WORD_EDGE_RE.sub("", token).casefold()


def _fix_letters(text: str) -> str:
    # Join runs of >= 3 isolated single letters separated by spaces and/or hyphens ("s o m-a").
    # Boundaries require whitespace outside the run, so we never glue neighbouring words.
    return _SINGLE_LETTERS_ONLY_RE.sub(lambda m: "".join(re.findall(r"[A-Za-z]", m.group(1))), text)


def recover_json_text(text: str) -> str:
    """If raw segment JSON leaked into prose, salvage its `text` strings."""
    s = text or ""
    if not ("start" in s and ("\"text\"" in s or "\'text\'" in s)) and not _JSON_SEG_RE.search(s):
        return s

    def repl(m: re.Match) -> str:
        values = []
        for f in _JSON_TEXT_FIELD_RE.finditer(m.group(0)):
            try:
                values.append(json.loads(f'"{f.group(1)}"'))
            except ValueError:
                values.append(f.group(1))
        return " ".join(values)

    cleaned = _JSON_SEG_RE.sub(repl, s)
    stripped = cleaned.strip()
    if stripped.startswith("[") and '"text"' in stripped:
        try:
            parsed = json.loads(stripped)
            if isinstance(parsed, list):
                vals = [str(r.get("text", "")) for r in parsed if isinstance(r, dict) and r.get("text")]
                if vals:
                    return " ".join(vals)
        except ValueError:
            pass
    return cleaned


def collapse_loops(tokens: list[str]) -> list[str]:
    """Collapse repetition loops of 1–3 words >= 3 consecutive times down to <= 2 (stutter tidy)."""
    out: list[str] = []
    for token in tokens:
        if not token:
            continue
        out.append(token)
        for k in (3, 2, 1):
            while len(out) >= k * 3:
                a = [_norm(x) for x in out[-k:]]
                b = [_norm(x) for x in out[-2 * k:-k]]
                c = [_norm(x) for x in out[-3 * k:-2 * k]]
                if not all(a):
                    break
                joined = "".join(a)
                if (k > 1 and len(joined) >= 4) or (k == 1 and len(joined) >= 3):
                    if a == b == c:
                        # Keep longest of matching 2x burden first to limit earworm captions.
                        out = out[:-k]
                        continue
                break
    return out


def clean_fragment_text(text: Any) -> str:
    s = recover_json_text(str(text or "")).replace("\x00", " ")
    s = s.replace("\r", " ").replace("\n", " ").replace("\t", " ")
    for regex in (_SPECIAL_TOKEN_RE, _RANGE_RE, _BRACKET_SEC_RE, _CLOCK_TS_RE, _EMPTY_BRACKET_RE, _NOTE_GLYPH_RE):
        s = regex.sub(" ", s)
    # Now that brackets around deleted ranges are gone, sweep empty pairs once more.
    s = _EMPTY_BRACKET_RE.sub(" ", s)

    # Pure numeric/symbol-only lines (timestamps alone) carry no words.
    if not re.search(r"[A-Za-z\u0600-\u06FF\u00C0-\u024F]", s, flags=re.UNICODE):
        return ""

    s = _fix_letters(s)
    s = re.sub(r"\s+([,.;:!?،؛])", r"\1", s)
    s = re.sub(r"\.{2,}", "…", s)
    s = re.sub(r"([،,;])\1+", r"\1", s)

    out = collapse_loops([t for t in s.split(" ") if t])
    s = " ".join(out)
    s = re.sub(r"\s+([,.;:!?،؛])", r"\1", s)
    # No raw stray clock/JSON markers survived anywhere.
    s = _EMPTY_BRACKET_RE.sub(" ", s)
    return s.strip(" ")


def strip_overlap(prev_text: str, next_tokens: list[str]) -> list[str]:
    prev_tokens = prev_text.split()
    if len(prev_tokens) < 2 or len(next_tokens) < 2:
        return next_tokens
    for k in range(min(12, len(prev_tokens), len(next_tokens)), 1, -1):
        tail = [_norm(t) for t in prev_tokens[-k:]]
        head = [_norm(t) for t in next_tokens[:k]]
        if all(tail) and tail == head:
            letters = sum(len(x) for x in tail)
            if letters >= 14 or k >= 4:
                return next_tokens[k:]
    # Join a word hyphen-broken at a chunk boundary ("… kuanz-…" + "isha…" is left intact unless explicit hyphen).
    if prev_tokens[-1].endswith(("-", "–")) and next_tokens[0][:1].islower():
        a = prev_tokens[-1].rstrip("-–")
        if len(a) >= 2:
            return [a + next_tokens[0]] + next_tokens[1:]
    return next_tokens


def clean_segments(raw_segments: Any) -> list[dict]:
    if not isinstance(raw_segments, list):
        return []
    cleaned: list[dict] = []
    for row in raw_segments:
        if not isinstance(row, dict):
            continue
        try:
            start = max(0.0, float(row.get("start", 0) or 0))
            end = max(start, float(row.get("end", start) or start))
        except (TypeError, ValueError):
            start, end = 0.0, 0.0
        txt = clean_fragment_text(row.get("text", ""))
        if not txt:
            continue
        if cleaned:
            toks = strip_overlap(cleaned[-1]["text"], txt.split())
            txt = clean_fragment_text(" ".join(toks))
        if txt:
            cleaned.append({"start": round(start, 2), "end": round(end, 2), "text": txt})
    return cleaned


def expand_sentences(segs: list[dict]) -> list[dict]:
    """Split multi-sentence Whisper chunks into sentence spans with interpolated start seconds."""
    pieces: list[dict] = []
    for seg in segs:
        parts = [p.strip() for p in _SENTENCE_SPLIT_RE.split(seg["text"]) if p and p.strip()]
        if not parts:
            continue
        total_ch = sum(len(p) for p in parts) or 1
        cursor = seg["start"]
        span = max(0.0, seg["end"] - seg["start"])
        for i, p in enumerate(parts):
            part_span = span * (len(p) / total_ch)
            end = seg["end"] if i == len(parts) - 1 else cursor + part_span
            pieces.append({"start": cursor, "end": end, "text": p})
            cursor = end
    return pieces


def finish_sentence(text: str) -> str:
    s = text.strip().rstrip("،,;؛:")
    if not s:
        return s
    if s[-1] not in ".!?…؟":
        s += "."
    s = s[:1].upper() + s[1:]
    return re.sub(r"([.!?])\s+([a-z])", lambda m: m.group(1) + " " + m.group(2).upper(), s)


def paragraphs_from_segments(cleaned: list[dict], max_words: int = 52) -> list[dict]:
    pieces = expand_sentences(cleaned) if cleaned else []
    paragraphs: list[dict] = []
    buf: list[str] = []
    start_t: float | None = None
    prev_end = 0.0

    def flush() -> None:
        nonlocal buf, start_t
        if not buf:
            return
        txt = finish_sentence(" ".join(buf))
        if txt:
            paragraphs.append({"start": int(round(start_t or 0)), "end": round(prev_end, 2), "text": txt})
        buf, start_t = [], None

    for part in pieces:
        st = float(part["start"])
        en = float(part["end"])
        gap = st - prev_end
        wc = len(" ".join(buf).split())
        if buf and gap >= 2.8 and wc >= 14:
            flush()
        wc = len(" ".join(buf).split())
        if buf and wc >= max_words:
            flush()
        if start_t is None:
            start_t = st
        buf.append(part["text"])
        prev_end = en
        buf_wc = len(" ".join(buf).split())
        is_end_punc = part["text"].endswith(_PUNCT_AT_END)
        if buf_wc >= max_words or (is_end_punc and buf_wc >= 24):
            flush()
    flush()
    return paragraphs


def fallback_paragraphs(text: Any) -> list[dict]:
    rows: list[dict] = []
    # Line breaks become synthetic spans (no seek links exposed without real segment starts).
    chunks = [c for c in _SENTENCE_SPLIT_RE.split(str(text or "").replace("\r", "\n")) if c and c.strip()]
    for i, raw in enumerate(chunks):
        c = clean_fragment_text(raw)
        if c:
            rows.append({"start": 0.0, "end": 0.0, "text": c, "_no_time": True})
    # Drop consecutive duplications inside unstructured fallback lines too.
    cleaned_rows: list[dict] = []
    for row in rows:
        txt = row["text"]
        if cleaned_rows:
            txt = clean_fragment_text(" ".join(strip_overlap(cleaned_rows[-1]["text"], txt.split())))
        if txt and (not cleaned_rows or txt != cleaned_rows[-1]["text"]):
            row["text"] = txt
            cleaned_rows.append(row)
    paras = paragraphs_from_segments(cleaned_rows)
    out = []
    for p in paras:
        out.append({"start": None, "end": None, "text": p["text"]})
    return out


def clean_transcript_payload(transcript: Any) -> dict | None:
    raw = dict(transcript) if isinstance(transcript, dict) else {"text": str(transcript or "")}
    segments = raw.get("segments")
    clean_segs = clean_segments(segments)
    has_times = isinstance(segments, list) and len(clean_segs) > 0 and all(
        isinstance(r, dict) and r.get("start") is not None for r in clean_segs
    )
    if has_times:
        paras = [p for p in paragraphs_from_segments(clean_segs) if p.get("text")]
    else:
        paras = fallback_paragraphs(raw.get("text", ""))

    text = "\n\n".join(p["text"] for p in paras if p.get("text"))
    if not text:
        return None

    out = dict(raw)
    out["text"] = text
    out["segments"] = list(paras) if has_times else [{"text": p["text"]} for p in paras]
    # Mark cleaner pass so future tooling can tell cleaned transcripts.
    out["cleaned"] = True
    return out
