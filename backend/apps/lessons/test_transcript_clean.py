"""Pure stdlib unit tests for ASR transcript cleaning (runs via unittest or pytest without DB)."""
import unittest

from apps.lessons.transcript_clean import (
    clean_fragment_text,
    clean_transcript_payload,
    strip_overlap,
)


class TranscriptCleanTests(unittest.TestCase):
    def test_strips_asr_tokens_ranges_clocks_and_json(self):
        raw = '<|0.000|> Salaam [00:04 --> 00:09] texto <|endoftext|> {"start": 10, "end": 14, "text": "Hudaybiyya"}'
        cleaned = clean_fragment_text(raw)
        self.assertIn("Salaam", cleaned)
        self.assertIn("Hudaybiyya", cleaned)
        self.assertNotIn("<|", cleaned)
        self.assertNotIn("-->", cleaned)
        self.assertNotIn("start", cleaned)
        self.assertNotIn("10", cleaned.replace("Hudaybiyya", ""))

    def test_joins_spaced_and_hyphen_letters_without_gluing_neighbours(self):
        cleaned = clean_fragment_text("Kanza s o m a neno t-a-r-i-f-a hivi")
        self.assertIn("soma", cleaned)
        self.assertIn("tarifa", cleaned)
        self.assertNotIn("somaneno", cleaned)
        self.assertNotIn("s om a", cleaned)

    def test_overlap_and_loops_removed(self):
        a = "Kama tulivyosema, sheria ya mufti ni"
        b = "Sheria ya mufti ni rahisishwikayo kunawatu wengi"
        out = strip_overlap(a, b.split())
        self.assertEqual(" ".join(out).lower(), "rahisishwikayo kunawatu wengi")
        looping = clean_fragment_text("Yeye yeye yeye yeye yeye anasema risala risala risala risala kwa watu")
        self.assertLessEqual(looping.count("yeye"), 2)
        self.assertLessEqual(looping.count("risala"), 2)

    def test_payload_builds_paragraphs_with_timestamps_and_clean_text_for_search(self):
        sentences = [
            "Bismillahi tunaanza somo hili ni tabia ya walimu wema.",
            "Yule aliye na ilimu ni amana kubwa kwa jamii ya waislamu.",
            "Sisi tunahitaji mawazo safi na nia nzuri katika kila kitu tunachojifunza.",
            "Mwalimu aliongeza kusema kwamba kuwa na nidhamu ni muhimu sana.",
            "Wahudhuriaji wote waliweza kutajwa maswali muhimu yenye mantiki.",
            "Miongoni mwa mafunzo hayo ni kujitambua haki ya mwenzako.",
            "Uhusiano mzuri husababisha upendo na huruma kati ya jamii.",
            "Kumbuka kuwa kufanya vema katika kazi hutoa baraka kubwa.",
        ]
        segs = [
            {"start": i * 5.2, "end": i * 5.2 + 4.4, "text": text}
            for i, text in enumerate(sentences)
        ]
        out = clean_transcript_payload({"segments": segs, "text": "old raw text\n00:01 --> 00:04 broken"})
        self.assertIsNotNone(out)
        text = out["text"]
        self.assertIn("\n\n", text)
        self.assertNotIn("broken", text)
        self.assertNotIn("\n00:", text)
        for seg in out["segments"]:
            self.assertIsInstance(seg["start"], int)
            self.assertTrue(seg["text"].endswith((".", "?", "!")) or seg["text"][-1] not in " \n")
            self.assertNotIn("\n", seg["text"])
        # Idempotent second pass does not duplicate text.
        twice = clean_transcript_payload(out)
        self.assertEqual(twice["text"], text)

    def test_plain_text_fallback_drops_timestamp_only_lines(self):
        raw = "00:00 --> 00:04.200\nSasa tunaendelea na mafunzo ya leo\n[0.00 -- >1.00]\n"
        # Note normal VTT arrow covered in clean_fragment_text
        out = clean_transcript_payload({"text": raw, "segments": []})
        self.assertIsNotNone(out)
        self.assertIn("Sasa tunaendelea", out["text"])
        self.assertNotIn("-->", out["text"])


if __name__ == "__main__":
    unittest.main()
