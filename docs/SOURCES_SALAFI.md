# Salafi content sources

Wired via `apps/athar-gateway`. Public base: `https://atharulilm.or.tz/athar`.

## 1. QuranEnc

- Base: `https://quranenc.com/api/v1`
- Gateway: `GET /athar/v1/quran/{path}`
- Examples:
  - `/athar/v1/quran/translations/list`
  - `/athar/v1/quran/translation/sura/{translation_key}/{sura}`
  - `/athar/v1/quran/translation/aya/{translation_key}/{sura}/{aya}`

- **Arabic Quran text of the site:** the `arabic_text` field, stored unchanged in `frontend/public/quran-text/v1/{surah}.json`. Write it again with `node scripts/quranText.mjs` (from `frontend/`); read the note in that script before changing it. See `docs/QURAN_TEXT_SOURCE.md`.

Prefer Salafi-aligned translation keys from the list endpoint (verify labels before featuring in UI).

## 2. HadeethEnc

- Base: `https://hadeethenc.com/api/v1`
- Gateway: `GET /athar/v1/hadeeth/{path}`
- Examples:
  - `/athar/v1/hadeeth/languages`
  - `/athar/v1/hadeeth/categories/list/?language=ar`
  - `/athar/v1/hadeeth/hadeeths/list/?language=ar&category_id=…`
  - `/athar/v1/hadeeth/hadeeths/one/?language=en&id=…`
  - `/athar/v1/hadeeth/hadeeths/multiple/?language=ar&ids=…` (batch fetch for index build)
  - `/athar/v1/hadeeth/hadeeths/search/?language=en&phrase=…` (official HadeethEnc text search; 3–120 chars, max 100 hits. Upstream `204` = no matches → gateway normalises to HTTP `200` with `data: []`.)
- Terms: credit HadeethEnc.com with a link to the hadith page (cards link `https://hadeethenc.com/{lang}/browse/hadith/{id}`) and do not modify translated text.

## 3. IslamHouse

- Base: `https://api.islamhouse.com/v1/{KEY}` (path includes key)
- Gateway: `GET /athar/v1/islamhouse/{path}`
- Keys: Admin → Integrations (superadmin) preferred; else host `ISLAMHOUSE_API_KEY`. Gateway returns **501** `islamhouse_key_required` if unset — no committed fallback.
- Examples:
  - `/athar/v1/islamhouse/main/sitecontent/ar/ar/json`
  - `/athar/v1/islamhouse/main/books/ar/ar/1/25/json/`
  - `/athar/v1/islamhouse/main/get-item/{id}/ar/json/`
- Alternate catalog (not proxied yet): `https://cnt.islamhouse.com/api/v1/books/list-books?locale=ar`

Filter featured books to known Salafi publishers/authors in product UI — API is broad.

## 4. Dorar

- Gateway: `GET /athar/v1/dorar/status`
- Requires host env `DORAR_API_KEY`. Without it the gateway returns **501** `dorar_token_required` (no HTML scrape).
- Upstream adapter ships after an Athar token is issued.

- **Mushaf** pages: Arabic from `quran-text/v1`, cut by `pages.json` (page ranges from quran-api `info.pages.references`); translations from `/athar/v1/quranapi/editions/{edition}/pages/{1..604}`. Quran text is never altered (no injected basmala or markers inside the text).
- Hadith Books filter by topic: HadeethEnc has no chapter numbers; `reference` cites `(volume/page) (number)`. `frontend/scripts/hadithBookIndex.mjs` builds `topicBooks.json` from HadeethEnc Arabic `attribution` (conservative: ignores "originally in …" remarks and non-Sahih works like Adab al-Mufrad) and `reference` citations. It is a static attribution view of HadeethEnc's selection, not a ruling.

## 4b. UmmahAPI — hadith kutub shelf only

- Base: `https://ummahapi.com/api`
- Gateway: `GET /athar/v1/ummah/hadith/{path}` (**allowlisted** collections only)
- Allowed:
  - `/collections` — list kutub
  - `/{collection}?page=&limit=` — paginated browse
  - `/{collection}/{number}` — one narration (decimal numbers ok, e.g. `2787.2`)
- Collections: `bukhari`, `muslim`, `abudawud`, `tirmidhi`, `ibnmajah`, `nasai`, `malik`, `nawawi`, `qudsi`
- Blocked: `dehlawi`, `/search`, `/random`, and all non-hadith Ummah services (prayer, zakat, …)
- Learner UI: `/hadith` → **Books** tab
- **C-SRC:** HadeethEnc stays the curated encyclopedia. Ummah `grade` is collection/upstream label — **not** Dorar hukm.

## 5. fawazahmed0/quran-api (learner Quran reader)

- CDN: `https://cdn.jsdelivr.net/gh/fawazahmed0/quran-api@1`
- Fallback: `https://raw.githubusercontent.com/fawazahmed0/quran-api/1`
- Gateway: `GET /athar/v1/quranapi/{path}` (auto `.min.json`)
- Examples:
  - `/athar/v1/quranapi/info`
  - `/athar/v1/quranapi/editions/eng-muhammadtaqiudd/1`
  - `/athar/v1/quranapi/editions/swa-alimuhsinalbarw/1`
- Used for the English and Swahili translations and the surah list. The Arabic comes from QuranEnc (section 1).
- **Audio / listen:** quran-api itself has no recitation JSON. Author recommends
  [EveryAyah](https://everyayah.com/) MP3s
  ([issue #64](https://github.com/fawazahmed0/quran-api/issues/64)); companion
  YouTube chapter maps are in [quran-videos](https://github.com/fawazahmed0/quran-videos)
  (`uploaded/{edition}.txt`). Learner `/quran` uses HTML5 audio from
  `https://everyayah.com/data/{ReciterFolder}/{SSS}{AAA}.mp3` (CORS `*`).
  Default reciter `Alafasy_128kbps`; learner UI offers a verified EveryAyah
  picker (persisted in `localStorage`). `/quran/dua` uses Quran ayat via this
  gateway plus the seeded Hisn Al-Muslim library book (IslamHouse PDF) — no
  invented dua text. Binary audio is **not** proxied through the JSON gateway —
  direct CDN keeps Range streaming intact; text/editions still go through
  `/athar/v1/quranapi/*`.
- **C-SRC note:** QuranEnc remains the preferred Salafi translation API and still
  has EN/SW keys (`english_*`, `swahili_*`). The `/quran` reader ships on
  fawazahmed0 for EN/SW; migrate
  translations to QuranEnc when product wants stricter Salafi-only editions.

## 6. Quran.com Content API (timing + Al-Sa'di tafsir delivery)

- Base: `https://api.quran.com/api/v4`
- Gateway: `GET /athar/v1/qurancom/{path}` (**allowlisted** paths only)
- Allowed:
  - `/chapter_recitations/{reciterId}/{chapter}?segments=true` — chapter MP3 URL +
    verse/word timestamps (technical timing metadata; not a mushaf source)
  - `/tafsirs/91/by_ayah/{sura}:{aya}` — **Al-Sa'di** Arabic tafsir text
  - `/resources/tafsirs`, `/resources/chapter_reciters` — discovery
- Word-by-word highlight on `/quran` uses reciter **7** (Al-Afasy murattal)
  segments. EveryAyah has **no** word timestamps; when word-sync is off the
  learner falls back to EveryAyah per-ayah MP3s.
- **C-SRC:** mushaf text comes from QuranEnc, translations from quran-api.
  Quran.com is used here for verified audio clocks + Salafi tafsir payload only.

## 7. Quran practice assist (muaalem) — not a source of truth

- Upstream: local [obadx/quran-muaalem](https://github.com/obadx/quran-muaalem) FastAPI app
- Gateway: `POST /athar/v1/muaalem/correct-recitation` → `MUAALEM_URL` (default `http://127.0.0.1:8001`)
- Purpose: assistive phoneme/tajweed hints for `/quran` Practice experience only
- **C-SRC:** model output is never mushaf/tafsir/hadith source of truth; UI must show advisory

## Not wired yet

| Source | Status |
|---|---|
| Tanzil / KFGQPC mushaf as primary | Optional; the mushaf text is QuranEnc's |

## Policy

See **C-SRC** in `ENGINEERING_CONTRACTS.md`.
