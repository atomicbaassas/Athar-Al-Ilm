/** Gate helpers mirrored from frontend/src/api/quran.js (no Vue import). */

export function splitAyahWords(arabic) {
  return String(arabic || "")
    .trim()
    .split(/[^\S\u00A0]+/)
    .filter(Boolean);
}

export function correctionMatchesTarget(result, chapter, verse) {
  if (chapter == null || verse == null) return true;
  const sura = Number(result?.start?.sura_idx);
  const aya = Number(result?.start?.aya_idx);
  return sura === Number(chapter) && aya === Number(verse);
}

export function wordIndicesFromMuaalemErrors(result) {
  const errors = Array.isArray(result?.errors) ? result.errors : [];
  const text = String(result?.uthmani_text || "");
  const words = splitAyahWords(text);
  const set = new Set();

  if (words.length && errors.length) {
    let cursor = 0;
    const ranges = words.map((w) => {
      const idx = text.indexOf(w, cursor);
      const start = idx >= 0 ? idx : cursor;
      const end = start + w.length;
      cursor = end;
      return { start, end };
    });
    for (const err of errors) {
      const a = Number(err?.uthmani_pos?.[0]);
      if (!Number.isFinite(a)) continue;
      const b = Number(err?.uthmani_pos?.[1]);
      const end = Number.isFinite(b) ? b : a + 1;
      ranges.forEach((r, i) => {
        if (r.end > a && r.start < end) set.add(i + 1);
      });
    }
  }

  if (!set.size && result?.start && result?.end) {
    const from = Number(result.start.uthmani_word_idx);
    const to = Number(result.end.uthmani_word_idx);
    if (Number.isFinite(from) && Number.isFinite(to) && to > from) {
      for (let i = from; i < to; i += 1) set.add(i + 1);
    } else if (Number.isFinite(from)) {
      set.add(from + 1);
    }
  }

  return [...set].sort((a, b) => a - b);
}

/**
 * Fails closed: advance only when a target is given, the response carries an
 * `errors` array, the matched span is the target ayah, and there are no errors.
 */
export function gateFromCorrection(data, surah, ayah) {
  const hasTarget = surah != null && ayah != null;
  const hasErrors = Array.isArray(data?.errors);
  const errors = hasErrors ? data.errors : [];
  const matched = hasTarget && correctionMatchesTarget(data, surah, ayah);
  const ok = hasTarget && hasErrors && matched && errors.length === 0;
  // Only surface wrong-word indices when the gate blocks on a matched ayah.
  const wrongWords =
    ok || !matched || !hasErrors ? [] : wordIndicesFromMuaalemErrors(data);
  let reason;
  if (!ok) {
    if (!hasTarget) reason = "target_required";
    else if (!hasErrors) reason = "malformed_response";
    else if (!matched) reason = "ayah_mismatch";
    else reason = "recitation_errors";
  }
  return {
    ok,
    reason,
    matched: data?.start
      ? `${data.start.sura_idx}:${data.start.aya_idx}`
      : null,
    target: hasTarget ? `${surah}:${ayah}` : null,
    errors: errors.length,
    advance: ok ? "allow" : "block",
    wrong_words: wrongWords,
    uthmani_text: data?.uthmani_text || "",
  };
}
