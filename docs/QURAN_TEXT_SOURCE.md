# Quran text: present edition and QuranEnc compared

2 January 2027. **The owner approved QuranEnc with font way A on 2 January 2027. A teacher approved it the same day.**

## Result

The present edition (`ara-quranuthmanihaf`, fawazahmed0/quran-api) splits **2,418 words in 1,735 ayat**. QuranEnc's `arabic_text` splits none. Letter by letter the two agree in **6,234 of 6,236 ayat**. The two that differ:

| Ayah | Present | QuranEnc | Difference |
|---|---|---|---|
| 2:72 | فَٱدَّٰرَٰٔتُمۡ | فَٱدَّٰرَٰءۡتُمۡ | Present has a hamza mark and no sukun. QuranEnc has a full hamza with sukun. |
| 11:41 | مَجۡرٜىٰهَا | مَجۡر۪ىٰهَا | The imala sign: present has a filled dot (U+065C), QuranEnc an open diamond (U+06EA). |

The comparison ignored spaces and mark encoding, as follows:

- Spaces, and the invisible U+200F the present edition has in 820 places.
- Hamza written as one character or as letter plus mark.
- Open tanwin: U+08F0, U+08F1, U+08F2 in the present edition; U+0657, U+065E, U+0656 in QuranEnc. The counts match exactly: 2,901, 1,807 and 1,935.

QuranEnc also puts a space after the ۞ sign (199 ayat), where the present edition has none. Its Arabic is the same under both English translations checked (`english_saheeh` 1.1.2, `english_hilali_khan` 1.1.3).

## The font needs a change first

QuranEnc's text in today's Amiri Quran font would be **wrong on screen**. The font has no U+065E, so 1,807 places show an empty box. It draws U+0657 and U+0656 as other signs (4,836 places).

![Three columns: the site now, QuranEnc in the present font, QuranEnc in the changed font](images/quran-text-source.png)

| Way to fix it | Text untouched | Look |
|---|---|---|
| **A. Teach the font the three codes (recommended).** Amiri Quran already has the right shapes; a copy of the font points QuranEnc's codes at them. | Yes | Same as now |
| B. Replace the three codes in the gateway | No: a rule on Quran text, which C-SRC and QuranEnc's terms do not allow | Same as now |
| C. Use the King Fahd Complex Hafs font that QuranEnc recommends | Yes | Every screen's Quran text changes; its licence, size and drawing were not checked |

Way A was tried on all 6,236 ayat. No boxes remain. Of 77,423 words compared, 77,421 come out with the same shapes in the same positions as now; the other two are the words in the table above. The font's open licence (OFL 1.1) allows changed copies.

Another edition from the present provider, `ara-quranuthmanienc`, joins these words but puts a space inside others (`ذَ ٰلِكَ`), so it does not help.

## Word highlight

Ayat whose word count equals the highest word number in the timings, out of 6,236:

| Timings | Now | With QuranEnc, ۞ kept with its word |
|---|---|---|
| Quran.com, nine reciters | 4,454 to 4,496 | 6,141 to 6,230 |
| Abdallah Humeid (our own files) | 6,236 | 4,501 until the files are converted, then 6,236 |

- **Quran.com reciters improve.** Six ayat stay one word out for all nine (2:181, 8:6, 13:37, 15:7, 27:20, 36:22), because Quran.com divides a phrase differently. The rest are gaps in single recordings.
- **Abdallah Humeid's files must change with the text.** They were made from the split words. Joining the two parts of each split word gives the right count in every ayah. The new files are in `frontend/public/quran-timings/humeid-v2/`, so text and timings go live together. The old files on the server are not touched.
- **۞ must stay with the word after it**, or the highlight is one word early in 199 ayat. QuranEnc uses a no-break space only there, so splitting on ordinary spaces is enough.

## What each screen needs

| Screen | Need |
|---|---|
| Reader, player, Practise, Duas | The Arabic of each surah from QuranEnc, unchanged, kept on the site in `frontend/public/quran-text/` |
| Practise | Nothing more. Words are matched without marks, so whole words match better |
| Mushaf pages | QuranEnc has no pages. Build each from the page list already used (`info`), which covers every ayah once in 604 pages |
| Memorise | It stores ayah numbers, not text. No record changes |
| Home page sample | 1:1 and 1:2 have no split word. Nothing to do |
| Offline downloads (`feat/offline-quran`) | Save the new address. Not live yet; if it goes live before the switch, surahs already saved sit under the old address and must be downloaded again |
| `apps/athar-cli` | Keep its copy of `splitAyahWords` the same as the site's |

QuranEnc's terms: do not change the content, name QuranEnc.com as source, show the version, and keep to the latest version. They are written for translations and do not mention the Arabic separately. They also do not say where the Arabic comes from.

## The teacher's check

1. 2:72 and 11:41, in the table above: is QuranEnc's writing right?
2. The last column of the picture: are the open tanwin drawn rightly?

| Date | Teacher | Result |
|---|---|---|
| 2 January 2027 | Name to be added by the owner | Approved (reported by the owner): 2:72, 11:41 and the open tanwin |

The tests read all 6,236 ayat and fail if a word is split (`frontend/src/api/quranText.test.js`).

Repeat the text comparison with `node frontend/scripts/quranTextCompare.mjs`.
