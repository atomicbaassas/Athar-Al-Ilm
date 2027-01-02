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
- **`docs/UI_RULES.md` is binding for layout:** navy `PageHeader` band beside `PageShell`, no back buttons or breadcrumbs, colour roles instead of hex or `dark:`, three pill buttons, 44px targets, `AppDialog`, `AtharLoader`, `BrandCover.vue` for generated covers.
- Hadith page: the first screen is the book shelf (`views/hadith/HadithShelfGrid.vue`), with Books / Topics / Saved and the topic filter; wide screens add Topics and Continue reading under it. An opened book or topic = the reader: list beside it on wide screens (`lg`), its own screen on phones, driven by the URL query (back gesture returns). One narration per screen with `HadithPager` (prev/next, arrow keys, swipe); sections Hadith / Explanation / Benefits / Words only where the source has them; settings (language, Arabic size, copy) in `HadithSettings`; the position opens "go to number" (books) or the filter (topics). Topic narrations are cited `HadeethEnc no. …` with `Also in` book citations (no chapter: sources lack it). Layout rules: `docs/UI_RULES.md`. Reference data: regenerate `frontend/src/views/hadith/topicBooks.json` with `node frontend/scripts/hadithBookIndex.mjs` (never hand-edit).
- Quran text uses **Amiri Quran** (`font-arabic`). Any replacement must draw every character of the Uthmani edition: the font before it lacked the open tanwin and showed empty boxes in 3,518 ayat.
- Memorising `/quran/memorise` is the learner's own record (`backend/apps/memorise`). Only a tap marks an ayah, never the practice check. Review gaps live in `MEMORISE_REVIEW_GAPS` and wait for a teacher's confirmation.
- Saved hadith and the Quran place belong to the account when signed in (`savedHadith.js`, `api/quranPosition.js`) and to the device otherwise.
- Quran `/quran` Reading: `Ayah cards` (Hadith-card style) or `Mushaf` (`views/quran/MushafPage.vue`, real pages from fawazahmed0 `/pages/{n}`). Never alter Quran/Hadith source text (C-SRC). The header menu closes on outside click/Escape. Active tab/query param is canonical `?tab=read|learn|listen|practice` (`mode=` legacy accepted at boot only).
- Quran Learning / Listening use **Athar Recitation Studio** (`views/quran/LargeAudioPlayer.vue`, single `<audio>` owned by `QuranView.vue`, surface state in `studioSurface.js` session `athar-quran-studio-surface`): Learning defaults `'inline'`, Listening defaults `'fullscreen'`; surfaces `'inline' | 'fullscreen' | 'mini'` are mutually exclusive (`Close`/Escape moves fullscreen → mini, never both Studio mini and `PlayerDock` on learn/listen). Player surfaces use theme roles (`bg-panel`/`bg-card`/`bg-page`, never a hardcoded navy slab in light mode; CSS vars adapt automatically via `[data-theme]`, never `dark:` classes). Both translation and Tafsir are **off by default** (`Arabic with` dropdown → `none` / `en` Hilali & Khan / `sw` Al-Barwani / `tafsir` Al-Sa'di); Tafsir and translation render inline inside `.studio-verse-scroll` and Tafsir loads lazily per visible row (never all 286 eagerly). Outer verse cards render only on Reading or when Studio surface is `'mini'`.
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
