# Athar Al 'Ilm — Claude / agent file map (Athar Al 'Ilm base)

@AGENTS.md

Project rules: **`AGENTS.md`**. Workspace parent: `~/AIO Devs/CLAUDE.md`.

## Own this product

Athar Al 'Ilm is a **Tadabbur MIT fork** + Salafi content gateway. Canonical remote: GitHub `atomicbaassas/Athar-Al-Ilm`. Upstream Tadabbur: `mohhomadfarman/Tadabbur`. Live Contabo runs the Tadabbur stack — see **`HANDOFF.md`**.

## High-value paths

| Path | Role |
|---|---|
| `AGENTS.md` | Agent entry |
| `HANDOFF.md` | Cutover / live Contabo / what not to delete |
| `.ux-profile.md` | UI taste, bans, a11y, icons, voice |
| `docs/ENGINEERING_CONTRACTS.md` | Binding C-* |
| `docs/SOURCES_SALAFI.md` | Allowed APIs |
| `apps/athar-gateway/` | Salafi JSON proxy |
| `frontend/` | Vue learner + admin |
| `frontend/src/components/common/EmptyState.vue` | Shared empty / filtered-zero |
| `frontend/src/composables/useFieldErrors.js` | Blur-first form errors |
| `docs/UI_RULES.md` | Binding layout, spacing, back-button, cover and Hadith/Quran card rules |
| `frontend/src/components/common/PageShell.vue` / `PageHeader.vue` | Shared page container + header (no `backTo`) |
| `frontend/src/components/common/BrandCover.vue` | Only generated cover (courses, subjects, topics, fallbacks) |
| `frontend/src/views/hadith/` | Topic/Book panes (`HadithTopicPane`, `HadithBookPane`), `HadithCard`, `HadithPager`, `citations.js` |
| `frontend/src/views/quran/MushafPage.vue` | Mushaf book-page mode (`/pages/{n}` via gateway) |
| `frontend/src/views/quran/QuranView.vue` | Read (one tab) and Practise; owns the single `<audio>` |
| `frontend/src/views/quran/QuranPlayer.vue` / `playerState.js` | Recitation player: hidden, normal, open (kept for the visit); room above the phone bar |
| `frontend/src/views/quran/AyahRow.vue` / `ReaderSettings.vue` | Ayah rows (`bg-now` for the current one) and the one settings sheet; Tafsir off by default, loaded for visible rows |
| `backend/` | Django API / curriculum |
| `deploy/contabo/deploy-tadabbur.sh` | Prod app deploy |
| `docker-compose.dev.yml` | Local stack |

## Do not

- Point AI clients at Yuxor/GPU directly — use `http://127.0.0.1:3456`.
- Commit `.env` or Contabo secrets.
- Reintroduce LearnHouse images/compose on Contabo.
- Force-push rewritten `main` without explicit user ask.
- Treat LLM output as religious source of truth (**C-SRC**).
- Add back buttons or breadcrumbs on learner/admin screens (only the Quran and Hadith readers' phone bars have one), or re-add `PageHeader` `backTo` props.
- Commit without running `npm run lint`, `npm test -- --run`, `apps/athar-gateway` `npm run check`, `npm run build` (`SSG_ORIGIN=http://127.0.0.1:9 SSG_ALLOW_FALLBACK=1` locally; never omit `SSG_ORIGIN`), then `npm run e2e` on that build.

## UI/UX skills

Taste, a11y, bans, voice, and icon library for this project live in `.ux-profile.md`.
Run `setup-ui-ux-skills` again only to change those defaults.
Before UI or microcopy work, read `.ux-profile.md`, then the matching domain skill (page-patterns, viewports, forms, surfaces, loaders, empty-states, copy, motion).
Before creating a new page, read `page-patterns` and name the pattern. Do not write page markup until the pattern is named.
Layouts must pass `viewports` at 375px and 1280px.
Before finishing UI, run `ux-audit`.
Skill install root in this repository: `.agents/skills/` — read `.agents/skills/<name>/SKILL.md` when invoking a skill.
