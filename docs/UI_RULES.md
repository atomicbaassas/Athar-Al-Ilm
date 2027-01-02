# UI rules

Binding for every screen, alongside `.ux-profile.md` and `.agents/skills/`. Where this file and a skill in `.agents/skills/` disagree, this file wins.

1. **One container.** `PageShell` (1440px with fluid side space; `detail` 960px and `reading` 768px columns inside it). No other page widths or page padding. Admin pages use the same component and keep their compact widths (`.admin-area` in `main.css`).
2. **One header.** `PageHeader`: the navy title band, full width, placed beside `PageShell`, not inside it. Title, one line, optional tabs on its bottom edge. No back buttons (except the Quran and Hadith readers' phone bars, below), breadcrumbs, eyebrows or hand-built headings. The one exception is the hadith reader, which has no band (see "Hadith and Quran screens").
3. **Pill buttons in three kinds.** `athar-btn-main` (marigold) for the one main action, `athar-btn-primary` (navy) for the second, `athar-btn-secondary` (outlined) for the rest. One verb per action: "Start", "Continue", "Play all". Destructive actions use `athar-btn-danger` (red; its text uses the `on-danger` role). Icon-only buttons (back, share, settings, filter, save) are `athar-icon-btn`: a 44px tinted circle, `--field` beside a search box, `--on` (marigold) when something is set. Back is `pi-arrow-left`, share `pi-share-alt`, filter and settings `pi-sliders-h`.
4. **Say each thing once.** One status per item, one progress display per screen section, no repeated figures or repeated sentences on every row.
5. **One card** (`athar-card`, 14px corners; the sign-in card in `AuthCard.vue` has 20px); rows in a list share one frame with hairline dividers. No nested boxes or decorative gradients (the sunrise arches and prayer sky are the exceptions).
6. **One progress component:** `ProgressBar` with a single "n of N" label. At zero, show text only.
7. **Controls:** one toolbar line: `SearchBox` plus one `FilterSheet`, 52px high, 8px corners. Every filter, sort and view choice of a list (categories, language, Surahs/Juz/Pages, status…) is a group in that sheet: no chips, segmented rows or dropdowns beside the search. The badge counts what is set. Hide controls that cannot change anything. Switches use `AdminSwitch` (`v-model` boolean, `label`; 44px button around a 24px track), the only switch in admin.
8. **Targets 44px**, body text 17px, never below 14px (see "Text sizes"), no page overflow at 360px or 1440px.
9. **Colour by role, never by hex.** `bg-card`, `text-heading`, `border-divider` and the rest live in `frontend/src/assets/theme.css` with a light and a dark value each. Do not write `dark:` variants. Admin is light only and uses the same roles (no Tailwind palette colours such as `gray-400`).
10. **One pop-up** (`AppDialog`, see "Forms open in a pop-up") and **one loading sign** (`AtharLoader`, blank for the first half second, says what is loading).
11. **Patterns** come from `src/assets/pattern` through the `.pattern-*` classes. Never behind Quran text.
12. **Movement:** `v-dock` on lists of covers, books, arches and prayer times. Off on touch screens and with reduced motion.

Kept on purpose: per-lesson play buttons and subject icons.

## Spacing

One scale, the same on every screen. No other margins, paddings or gaps between blocks.

| Where | Class |
|---|---|
| Page padding | from `PageShell` only (bottom 56px on phones, 80px above); pages add none |
| Left and right of a page | `px-gutter` / `var(--gutter)` only: 20px on a small phone to 100px on a wide screen. Beside a side menu (admin, dashboard) 20px to 40px |
| Title band | 32px above and below on phones, 48px on tablets, set by `.title-band` |
| Above and below a home page section | `py-section` (56px on a phone to 104px on a wide screen); a section that continues the one before it uses only `pb-section` |
| Band to content | from `PageShell` only (32px) |
| Between page sections | `space-y-8` |
| Section heading to its content | `mb-3` |
| Between cards or grid items | `gap-7` for large cards, `gap-4` for small ones |
| Inside a card | `athar-card` (`p-5 sm:p-7`); inside it `gap-2` or `gap-3` |
| Empty or loading blocks | `py-16` |

Say the speaker's name once per screen.

## Text sizes

Only these, set in `frontend/src/assets/theme.css`. No `text-[…px]` and no `sm:text-…` pairs: headings grow
evenly from a 360px phone to a 1440px screen by themselves. Reading sizes do not change with the screen.

| Class | Phone → wide screen | Use |
|---|---|---|
| `text-xs` | 14 | pills, hints, small figures (the smallest text allowed) |
| `text-sm` | 15 | labels, secondary lines, admin text |
| `text-base` | 17 | body |
| `text-lg` | 17 → 19 | lead line |
| `text-xl` | 19 → 21 | card title |
| `text-2xl` | 21 → 24 | section heading, pop-up title |
| `text-3xl` | 25 → 30 | large section heading |
| `text-4xl` | 27 → 36 | dashboard greeting, home page sub-section |
| `text-5xl` | 30 → 46 | home page section |
| `text-6xl` | 32 → 50 | page title |
| `text-7xl` | 38 → 72 | home page headline only |

Quran and hadith text in Arabic keeps its own sizes, because the reader chooses them. Boxes you type in
show at least 16px on phones and tablets (`main.css`), or the phone zooms the page.

## Admin area

- **Bar:** one 64px bar on every screen width, same colour and bottom line as the logo row of the side menu, so
  the two read as one. It holds one account button (name, language, visit site, sign out). Phones add the menu
  button and the logo. Page titles are not in the bar.
- **Title:** `AdminPageHeader` at the top of the page: title, its description under it, the main button beside them.
- **Lists:** `AdminPageHeader` with one main button, one toolbar line, then `AdminList` with `AdminRow`. The
  row opens the record. Every other action is in the row's menu with a text label. Nothing appears on hover only.
  State is an `AdminPill`. Figures go in `side`, which phones leave out.
- **Delete questions:** `ConfirmDelete`.

## Forms open in a pop-up

Create and edit forms open in `AppDialog` over the page they belong to. Settings pages stay pages.

- `md` for a question or up to four short boxes, `lg` for one column, `xl` for two columns or a content editor.
  `lg` and `xl` fill the screen on phones. The title and the buttons stay in view while the middle scrolls.
- No cards inside. Group with `space-y-5`; a second column gets a thin line before it.
- Save closes the form and refreshes the list. Lessons, email campaigns and email templates stay open, because
  translating, previewing or sending follows a save.
- Closing with unsaved text asks first: pass the form as `guard`. Forms with their own address (tracks, subjects,
  lessons, books) are child routes and use `useUnsavedChanges` instead, never both.

## Covers

`components/common/BrandCover.vue` is the only generated cover (courses, subjects,
lessons, hadith topics, library fallbacks): navy, marigold, coral in turn, each with
its own pattern. Pass the slug as `seed` and the position among siblings as `step`.
Track cards use `TrackCover`. Decorative only:
the name must also be real text next to it unless the banner shows it as `title`
(then give the link an accessible name). Hadith books have fixed colours in `views/hadith/bookColours.js`, the same on the
homepage shelf and the Hadith page.

## No flicker, no jumps

- **A loader is as tall as what replaces it.** Give `AtharLoader` a `min-h-[…]` when anything sits below it.
- **Keep the old content while new content loads** (filters, search, paging). Show a loader only when there is nothing to show yet.
- **Start in the loading state.** A page that fetches on mount starts with `loading = true`, never with an empty message.
- **`PageHeader` without a title** holds the band's place while a record loads.
- **Prerendered pages:** the server sends the home page for addresses without their own file. The script in `index.html` sets `data-waiting` on `<html>` until the app has drawn the right page and language, and `data-signed-in` hides anything marked `data-guest` (log in, register). `App.vue` removes both. Mark new signed-out-only links with `data-guest`.
- **Fonts:** Readex Pro is preloaded, with a fallback of the same width in `main.css`. Pages that open on Arabic text are listed in `ARABIC_FIRST` in `App.vue`.
- **`public/sw.js`** stores only successful answers. Raise `CACHE_VERSION` when its rules change.

## Hadith and Quran screens

- **Hadith shelf** (`views/hadith/HadithShelfGrid.vue`, the first screen of `/hadith`): the nine books as covers in shelf order, three across on phones and nine from `lg`, with `bookColours.js` colours and `components/home/shelf.js` calligraphy. The cover is decoration; the name and count are real text below it. A count that is not known yet is left out, never shown as 0. Beside an open narration the books are rows (`HadithBookRow.vue`).
- **Hadith reader:** one narration per screen (`HadithTopicPane`, `HadithBookPane`, drawn by `HadithCard`). Below `lg`: `HadithReaderBar` on top (back to the list; the book or topic name, which opens the list with its search in a sheet, `HadithChooser`; save, share, settings), `HadithPager` fixed above the phone bar around the position. From `lg`: the list, the hadith with its actions at the foot, and a side panel. The reader fills the width, without `PageHeader`.
- **Section control** (`SegmentedControl`): Hadith, Explanation, Benefits, Words. Only sections the source has are offered; with none there is no control and no side panel (book narrations). Phones swap the text in place; wide screens keep the hadith and change the side panel. Each new narration starts on the hadith.
- Grade and attribution are pills with exactly the source's words. Language, Arabic text size and copy are in `HadithSettings` (`SheetPanel`). The position opens a box: go to a number (books), filter the topic's narrations (topics). Paging updates the URL with `router.replace` so Back returns to the list.
- Topic narrations are cited only as `HadeethEnc no. …`; each book's name, hadith number and volume/page go in **Also in** (never another book's number in the heading, and never invent chapter or page when the source lacks them).
- `HadithCard` with `listed` is the shorter card for lists of narrations, such as search results.
- Quran `/quran` has one **Read** tab: ayah rows (`AyahRow.vue`, the ayah's menu on its arch number) or a **Mushaf** page (`MushafPage.vue`). Quran text is rendered verbatim: never strip marks or inject text (C-SRC). The current ayah sits on `bg-now`. Next and previous surah are buttons after the last ayah; swiping also works.
- **Quran reader bar on phones** (`ReaderBar.vue`): a back button to the surah list, then the surah's name, which opens the list in a `SheetPanel` with its search and filter. Choosing there stays in the reader, so Back still leads to the list.
- The recitation player (`QuranPlayer.vue`) has three states, kept for the visit: **hidden** (a thin line), **normal** (the bar) and **open** (full screen, `role="dialog"`, Escape goes back). The page keeps the only `<audio>` and leaves room above the phone bar: 54px when hidden, 142px (77px from `lg`) when normal. The bar and the full screen share one set of controls (`PlayerBar.vue`): change them there. The reciter's name on the left opens every reciter in a sheet with a search (`ReciterPicker.vue`). One button on the right changes the size in every state (`PlayerSize.vue`): thin line, bar, full screen, and round again. Hiding, opening, settings, translation and tabs other than Practise never stop the recitation.
- One **settings sheet** (`ReaderSettings.vue` in `SheetPanel`): view, reciter, translation or Tafsir, repeat, speed, sleep timer, word highlight and text size. A bottom sheet below `lg`; from `lg` a panel beside the page, clear of the header and the player, and modal over the open player. The translation defaults to English and **Tafsir starts off**; Tafsir loads only for the rows near the screen.
- **Phone frame** (below `lg`): the four-section bar at the bottom (`PhoneBar`) for signed-in learners only, no site header on Quran and Hadith, and everything fixed to the bottom sits above `--phone-bar`.
- `PlayerDock.vue` is for Practise only (it holds the microphone button). Both players use role classes only, never a hardcoded navy band or white text on a light surface.
- `AppHeader` shows one account button: "Sign in" for visitors, the first name (to `/dashboard`) for signed-in learners. No "Create account" button there.
- **Heroes run behind the header:** the landing scene and every `PageHeader` carry `under-bar`, so the site header floats on them, in both modes and at every width. `--under-bar` in `main.css` is the header's height; change them together. Quran has no navy band on a computer. Quran and Hadith have no site header on a phone. Under the email banner the header keeps its own background.
- **Phone menu** (`PhoneMenu.vue`): one menu icon, in `AppHeader` and on the navy band of Quran and Hadith. It opens a sheet with a list: Home (the landing page), the four sections for visitors (signed-in learners have them in the phone bar), sign-in or dashboard, language and theme. It closes on a choice, an outside tap or `Escape`.

## Sign-in pages and password boxes

- Log in, sign up, forgot password and reset password all use `components/auth/AuthCard.vue`. The card starts at a fixed height from the top, so it does not move when something inside it appears or goes.
- Order: fields, main button, "or", Google's button, then the link strip. `GoogleSignInButton` hides itself and the "or" when Google sign-in is off or blocked. Google draws the button; do not replace it with our own.
- Every password or key box uses `components/common/PasswordField.vue` (eye button to show or hide).
- Placeholders say what to do ("Enter your email"). The label always stays above the box, and rules such as "At least 8 characters" sit below it.
