# Athar Al 'Ilm (أثر العلم) — Agent Instructions

Islamic educational platform on a **Tadabbur MIT fork** (Vue + Django), branded for Ahlul Athar / Athar Al 'Ilm. Live Contabo runs the Tadabbur stack. Binding contracts: **`docs/ENGINEERING_CONTRACTS.md`**. Sources: **`docs/SOURCES_SALAFI.md`**.

## Non-negotiables

- **Salafi sources only** for Quran/Hadith/books: QuranEnc, HadeethEnc, IslamHouse (Dorar when `DORAR_API_KEY` exists); UmmahAPI classical kutub shelf only per C-SRC delta (never Ummah search/random). No Quran.com scrapers, no AI-invented religious content as source of truth. See **C-SRC**.
- Content APIs go through **`apps/athar-gateway`** (`/athar/` on prod). Browser never holds IslamHouse/Dorar keys.
- Secrets never committed. Branch first (`feat/`, `fix/`, `chore/`). Push to **origin** only.
- `origin` = `atomicbaassas/Athar-Al-Ilm`. `upstream` = `mohhomadfarman/Tadabbur`.
- Bilingual EN/AR + RTL (**C-I18N**). Keep MIT LICENSE + Athar Al 'Ilm attribution.

## Stack

| Piece | Where |
|---|---|
| Learner + admin UI | `frontend/` (Vue 3 + Vite) |
| API / curriculum | `backend/` (Django 5 + DRF + MongoDB) |
| Salafi JSON proxy | `apps/athar-gateway` (Node 22 on the server, 24 in CI; no deps) |
| Local compose | `docker-compose.dev.yml` |
| Prod host | Contabo `contabo` + Cloudflare `atharulilm.or.tz` |
| UX profile | `.ux-profile.md` (navy and marigold, light and dark mode, PrimeIcons, Warm & Humancentric) |

## UI / UX

- Read `.ux-profile.md` before layout, copy, or interaction changes.
- New page → name a `page-patterns` pattern before markup; finish with `ux-audit`.
- Shared UI helpers: `EmptyState.vue`, `AtharLoader.vue`, `AppDialog.vue`, `useFieldErrors.js`.
- Learner + admin strings: EN / AR / SW (`frontend/src/i18n/`) — EN/AR/SW key parity is tested. Admin texts: `i18n/admin/<area>.json` (`admin.<area>.*`, loaded only with the admin pages). Legal, launch and video pages: `i18n/pages/*.json`.
- Admin: forms open in `AppDialog`, lists use `AdminList`/`AdminRow`, text sizes only `text-xs`…`text-7xl` (they already follow the screen width).
- **`docs/UI_RULES.md` is binding for layout:** navy `PageHeader` band beside `PageShell`, no back buttons (only the Quran and Hadith readers' phone bars have one) or breadcrumbs, colour roles instead of hex or `dark:`, three pill buttons, 44px targets, `AppDialog`, `AtharLoader`, `BrandCover.vue` for generated covers.
- Hadith page: the first screen is the book shelf (`views/hadith/HadithShelfGrid.vue`), with Books / Topics / Saved and the topic filter; wide screens add Topics and Continue reading under it. An opened book or topic = the reader: list beside it on wide screens (`lg`), its own screen on phones, driven by the URL query (back gesture returns). One narration per screen with `HadithPager` (prev/next, arrow keys, swipe); sections Hadith / Explanation / Benefits / Words only where the source has them; settings (language, Arabic size, copy) in `HadithSettings`; the position opens "go to number" (books) or the filter (topics). Topic narrations are cited `HadeethEnc no. …` with `Also in` book citations (no chapter: sources lack it). Layout rules: `docs/UI_RULES.md`. Reference data: regenerate `frontend/src/views/hadith/topicBooks.json` with `node frontend/scripts/hadithBookIndex.mjs` (never hand-edit).
- Arabic Quran text is QuranEnc's, unchanged, in `frontend/public/quran-text/` (`scripts/quranText.mjs`; never hand-edit; C-SRC rule 9). Abdallah Humeid's word timings in `public/quran-timings/` count its words.
- Quran text uses **Amiri Quran** (`font-arabic`, file `athar-quran.woff2`: the original plus QuranEnc's three open tanwin codes). Any replacement must draw every character of the Uthmani edition: the font before it lacked the open tanwin and showed empty boxes in 3,518 ayat.
- Memorising `/quran/memorise` is the learner's own record (`backend/apps/memorise`). Only a tap marks an ayah, never the practice check. Review gaps live in `MEMORISE_REVIEW_GAPS` and wait for a teacher's confirmation.
- Saved hadith and the Quran place belong to the account when signed in (`savedHadith.js`, `api/quranPosition.js`) and to the device otherwise.
- Quran `/quran` tabs: **Read**, Memorise, Practise, Du'a. Old `tab=learn`, `tab=listen` and `mode=` links open Read (`experienceFrom` in `api/quran.js`). Read: ayah rows (`AyahRow.vue`) or `Mushaf page` (`views/quran/MushafPage.vue`, real page ranges from `quran-text/v1/pages.json`), chosen in Reader settings. Never alter Quran/Hadith source text (C-SRC).
- Read recites through `QuranPlayer.vue` (states `hidden` / `normal` / `open`, kept in `sessionStorage['athar-quran-player']`); `QuranView.vue` owns the single `<audio>`. Reader settings (`ReaderSettings.vue`) is one sheet: bottom sheet below `lg`, side panel from `lg`. The current ayah uses `bg-now`. A reciter without word timings plays ayah by ayah with no highlight, never another reciter's voice. Translation defaults to English, Tafsir off and loaded only for rows near the screen. Below `lg` the phone frame applies (`PhoneBar`, `--phone-bar`). `PlayerDock.vue` is Practise only.
- Tracked VectorLab UI skills live under `.agents/skills/<skill>/SKILL.md` (`page-patterns`, `viewports` 375 & 1280 px, `surfaces`, `icon-buttons` 44px real dimensions, `ux-audit`); context on icon/motion/contrast via `.ux-profile.md` and CSS custom properties `rgb(var(--...))`.

## Commands

```bash
# Dev stack
docker compose -f docker-compose.yml -f docker-compose.dev.yml up --build

# Athar gateway
cd apps/athar-gateway && node server.js
cd apps/athar-gateway && npm run check

# Practice CLI (gateway → muaalem; agent-friendly)
cd apps/athar-cli && node bin/athar.js practice --help
cd apps/athar-cli && node bin/athar.js practice status --json
cd apps/athar-cli && node bin/athar.js practice correct --file ./a.wav --surah 1 --ayah 1 --json

# Contabo app deploy (pulls origin/main into /opt/athar-tadabbur)
./deploy/contabo/deploy-tadabbur.sh

# Hadith topic→book attribution index (rebuild if HadeethEnc content changes)
node frontend/scripts/hadithBookIndex.mjs

# Contabo gateway (only when gateway code or host nginx /athar changes)
# Note: pushing main also deploys the app (GitHub Actions, after its tests). deploy-tadabbur.sh deploys by hand.
./deploy/contabo/deploy-gateway.sh
```

## Read next

| Doc | Why |
|---|---|
| `docs/ENGINEERING_CONTRACTS.md` | Binding C-* rules |
| `docs/SOURCES_SALAFI.md` | Allowed APIs |
| `HANDOFF.md` | Cutover / live Contabo state |
| `.ux-profile.md` | UI taste, bans, a11y, icons |
| `README.md` | Upstream Athar Al 'Ilm setup |
