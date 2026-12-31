# UI rules

Binding for every screen, alongside `.ux-profile.md` and `.agents/skills/`.

1. **One container.** `PageShell` (1440px with fluid side space; `detail` 960px and `reading` 768px columns inside it). No other page widths or page padding. Admin pages use the same component and keep their compact widths (`.admin-area` in `main.css`).
2. **One header.** `PageHeader`: the navy title band, full width, placed beside `PageShell`, not inside it. Title, one line, optional tabs on its bottom edge. No back buttons, breadcrumbs, eyebrows or hand-built headings.
3. **Pill buttons in three kinds.** `athar-btn-main` (marigold) for the one main action, `athar-btn-primary` (navy) for the second, `athar-btn-secondary` (outlined) for the rest. One verb per action: "Start", "Continue", "Play all".
4. **Say each thing once.** One status per item, one progress display per screen section, no repeated figures or repeated sentences on every row.
5. **One card** (`athar-card`, 14px corners); rows in a list share one frame with hairline dividers. No nested boxes or decorative gradients (the sunrise arches and prayer sky are the exceptions).
6. **One progress component:** `ProgressBar` with a single "n of N" label. At zero, show text only.
7. **Controls:** one toolbar line: `SearchBox` plus one filter control, 52px high, 8px corners. Hide controls that cannot change anything.
8. **Targets 44px**, body text 17px, never below 14px, no page overflow at 360px or 1440px.
9. **Colour by role, never by hex.** `bg-card`, `text-heading`, `border-divider` and the rest live in `frontend/src/assets/theme.css` with a light and a dark value each. Do not write `dark:` variants. Admin is light only.
10. **One pop-up** (`AppDialog`) and **one loading sign** (`AtharLoader`, blank for the first half second, says what is loading).
11. **Patterns** come from `src/assets/pattern` through the `.pattern-*` classes. Never behind Quran text.
12. **Movement:** `v-dock` on lists of covers, books, arches and prayer times. Off on touch screens and with reduced motion.

Kept on purpose: per-lesson play buttons and subject icons.

## Spacing

One scale, the same on every screen. No other margins, paddings or gaps between blocks.

| Where | Class |
|---|---|
| Page padding | from `PageShell` only; pages add none |
| Band to content | from `PageShell` only (32px) |
| Between page sections | `space-y-8` |
| Section heading to its content | `mb-3` |
| Between cards or grid items | `gap-7` for large cards, `gap-4` for small ones |
| Inside a card | `athar-card` (`p-5 sm:p-7`); inside it `gap-2` or `gap-3` |
| Empty or loading blocks | `py-12` |

Say the speaker's name once per screen.

## Covers

`components/common/BrandCover.vue` is the only generated cover (courses, subjects,
lessons, hadith topics, library fallbacks): navy, marigold, coral in turn, each with
its own pattern. Pass the slug as `seed` and the position among siblings as `step`.
Track cards use `TrackCover`. Decorative only:
the name must also be real text next to it unless the banner shows it as `title`
(then give the link an accessible name). Hadith books have fixed colours in `views/hadith/bookColours.js`, the same on the
homepage shelf and the Hadith page.

## Hadith and Quran cards

- `views/hadith/HadithCard.vue` is the model for long text cards: header (reference + unambiguous grade tag), Arabic (`font-arabic`, `dir="rtl"`, generous line height), translation, folded `<details>` for Benefits/Explanation, footer facts `dl` (label column + value column), action row (A−/A+ Arabic size, Copy, Share, Save) and HadeethEnc.com link for credit.
- Topic cards show only `HadeethEnc no. …` in the header; each book's name, hadith number and volume/page go in **Also in** (never another book's number in the header, and never invent chapter or page when the source lacks them).
- One narration per screen (`HadithTopicPane`, `HadithBookPane`) with sticky `HadithPager` (Previous / n of N / Next; arrow keys, swipe). No "Open narration" buttons. Paging updates the URL with `router.replace` so Back returns to the list.
- Quran `/quran` Reading uses `Ayah cards` in this style plus **Mushaf** book-page mode (`MushafPage.vue`). Quran text is rendered verbatim — never strip marks or inject text (C-SRC).
- `AppHeader` mobile menu has no X/Close state and closes on outside click or `Escape`.
