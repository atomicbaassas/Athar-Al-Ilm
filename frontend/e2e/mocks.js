/**
 * Fixed answers for every request the site makes. Quran lines are copied from
 * src/components/home/verses.json; all other religious text is marked placeholder text.
 */
import { readFileSync } from 'node:fs'

const verses = JSON.parse(readFileSync(new URL('../src/components/home/verses.json', import.meta.url)))
const HADITH_EN = '[Placeholder hadith text for tests]'
const HADITH_AR = '[نص تجريبي للاختبار]'

const track = {
  slug: 'e2e-track',
  title: 'Test Track — Test Teacher',
  description: 'A track used only by the browser tests.',
  category: null,
  level: null,
  subject_count: 1,
  lesson_count: 2,
  is_beta: false,
}
const lessons = [
  { slug: 'e2e-lesson', title: 'Test lesson one', estimated_minutes: 5, order: 1 },
  { slug: 'e2e-lesson-two', title: 'Test lesson two', estimated_minutes: 5, order: 2 },
]
const subject = { slug: 'e2e-subject', title: 'Test subject', description: 'One test subject.', track_slug: track.slug, lessons }
const lesson = {
  ...lessons[0],
  summary: 'A short lesson used only by the browser tests.',
  subject_slug: subject.slug,
  subject_title: subject.title,
  track_slug: track.slug,
  track_title: track.title,
  content_blocks: [{ type: 'text', order: 1, body: { text: 'Test lesson text. '.repeat(20), source: 'Test source' } }],
  available_languages: [],
  active_lang: '',
  prev_lesson: null,
  next_lesson: { slug: lessons[1].slug, title: lessons[1].title, subject_slug: subject.slug },
}

const user = {
  id: 1,
  email: 'learner@example.test',
  username: 'learner',
  full_name: 'Test Learner',
  is_email_verified: true,
  email_verified: true,
}

const chapter = (n, name, count) => ({
  chapter: n,
  name,
  englishname: name,
  arabicname: name,
  verses: Array.from({ length: count }, (_, i) => ({ verse: i + 1 })),
})
// Only the two ayat the repository holds, so surah 1 is two ayat long here.
const chapters = [chapter(1, 'Al-Faatiha', 2), chapter(18, 'Al-Kahf', 110), chapter(36, 'Yaseen', 83), chapter(67, 'Al-Mulk', 30)]
const edition = (lines) => ({ chapter: lines.map((text, i) => ({ chapter: 1, verse: i + 1, text })) })
const editions = { 'eng-muhammadtaqiudd': verses.en, 'swa-alimuhsinalbarw': verses.sw }

// Thirty seconds of silence as a data URL: plays in both engines without a request.
function silence(seconds = 30) {
  const size = seconds * 8000
  const wav = Buffer.alloc(44 + size, 128)
  wav.write('RIFF', 0)
  wav.writeUInt32LE(36 + size, 4)
  wav.write('WAVEfmt ', 8)
  wav.writeUInt32LE(16, 16)
  wav.writeUInt16LE(1, 20)
  wav.writeUInt16LE(1, 22)
  wav.writeUInt32LE(8000, 24)
  wav.writeUInt32LE(8000, 28)
  wav.writeUInt16LE(1, 32)
  wav.writeUInt16LE(8, 34)
  wav.write('data', 36)
  wav.writeUInt32LE(size, 40)
  return `data:audio/wav;base64,${wav.toString('base64')}`
}
const timing = {
  audio_file: {
    audio_url: silence(),
    duration: 30000,
    timestamps: verses.ar.map((_, i) => ({
      verse_key: `1:${i + 1}`,
      timestamp_from: i * 15000,
      timestamp_to: (i + 1) * 15000,
      segments: [[1, i * 15000, (i + 1) * 15000]],
    })),
  },
}

const narration = { hadithnumber: 1, id: 1, arabic: HADITH_AR, english: HADITH_EN, grade: 'Sahih' }
const collections = [
  ['bukhari', 'Sahih al-Bukhari'], ['muslim', 'Sahih Muslim'], ['abudawud', 'Sunan Abi Dawud'],
  ['tirmidhi', "Jami' at-Tirmidhi"], ['ibnmajah', 'Sunan Ibn Majah'], ['nasai', "Sunan an-Nasa'i"],
  ['malik', 'Muwatta Malik'], ['nawawi', "Nawawi's 40"], ['qudsi', '40 Hadith Qudsi'],
].map(([key, name]) => ({ key, name, arabic_name: name, total_hadiths: 40 }))

const series = Array.from({ length: 7 }, (_, i) => ({ date: `2026-12-2${i}`, count: i + 1 }))

function answers(admin) {
  const profile = admin
    ? {
        ...user,
        role: 'admin',
        sections: ['curriculum', 'library', 'analytics', 'users', 'roles', 'registrations', 'translations',
          'announcements', 'features', 'feedback', 'badges', 'email', 'automations'],
      }
    : { ...user, role: 'student', sections: [] }
  // A mark is remembered for the page's lifetime, as the server would.
  const surah = { surah: 1, total: 2, memorised: 0, review: 0, marks: {} }
  const overview = { daily_goal: 2, surahs: [{ surah: 1, total: 2, memorised: 0, review: 0, next_ayah: 1 }] }

  return [
    ['POST', /^\/api\/v1\/analytics\/vitals\/$/, () => null],
    ['GET', /^\/api\/v1\/curriculum\/tracks\/$/, () => [track]],
    ['GET', /^\/api\/v1\/curriculum\/tracks\/e2e-track\/$/, () => ({ ...track, subjects: [{ ...subject, lesson_count: 2 }] })],
    ['GET', /^\/api\/v1\/curriculum\/subjects\/e2e-subject\/$/, () => subject],
    ['GET', /^\/api\/v1\/curriculum\/learn-settings\/$/, () => ({ banner_title: '', banner_subtitle: '' })],
    ['GET', /^\/api\/v1\/lessons\/e2e-lesson\/$/, () => lesson],
    ['GET', /^\/api\/v1\/library\/books\/$/, () => [{ id: 1, slug: 'e2e-book', title: 'Test book', author: 'Test author', language: 'en', page_count: 10 }]],
    ['GET', /^\/api\/v1\/library\/categories\/$/, () => ['Test subject']],
    ['GET', /^\/api\/v1\/features\/me\/$/, () => ({})],
    ['GET', /^\/api\/v1\/auth\/google\/config\/$/, () => ({ enabled: false, client_id: '' })],
    ['GET', /^\/api\/v1\/auth\/profile\/$/, () => profile],
    ['GET', /^\/api\/v1\/progress\/$/, () => ({
      total_lessons_completed: 1,
      enrolled_tracks: [track.slug],
      completed_lessons: [],
      current_streak_days: 2,
      week: [1, 0, 0, 0, 0, 0, 0],
      quran_position: { chapter: 1, verse: 1 },
      continue_learning: { lesson_slug: lesson.slug, lesson_title: lesson.title, subject_slug: subject.slug, subject_title: subject.title },
    })],
    ['GET', /^\/api\/v1\/progress\/track\/e2e-track\/$/, () => ({
      track_title: track.title,
      total_lessons: 2,
      completed_lessons: 1,
      subjects: [{ subject_slug: subject.slug, subject_title: subject.title, total_lessons: 2, completed_lessons: 1 }],
    })],
    ['GET', /^\/api\/v1\/progress\/tracks-progress\/$/, () => ({})],
    ['PUT', /^\/api\/v1\/progress\/quran-position\/$/, () => ({})],
    ['GET', /^\/api\/v1\/progress\/saved-hadith\/$/, () => []],
    ['GET', /^\/api\/v1\/progress\/quiz\/e2e-lesson\/$/, () => []],
    ['GET', /^\/api\/v1\/badges\/(me|unseen)\/$/, () => []],
    ['GET', /^\/api\/v1\/announcements\/active\/$/, () => []],
    ['GET', /^\/api\/v1\/memorise\/$/, () => overview],
    ['GET', /^\/api\/v1\/memorise\/1\/$/, () => surah],
    ['POST', /^\/api\/v1\/memorise\/1\/$/, (url, request) => {
      for (const { ayah, state } of request.postDataJSON().marks) surah.marks[ayah] = state
      const states = Object.values(surah.marks)
      surah.memorised = states.filter((s) => s !== 'new').length
      surah.review = states.filter((s) => s === 'review').length
      return surah
    }],
    ['GET', /^\/api\/v1\/analytics\/admin\/overview\/$/, () => ({
      total_users: 12,
      verified_users: 10,
      active_users_7d: 4,
      total_lessons_completed: 30,
      published_lessons: 2,
      feedback_average: 4.5,
      feedback_count: 2,
      signups_series: series,
      readers_series: series,
      top_tracks: [{ track_slug: track.slug, completions: 3 }],
    })],
    ['GET', /^\/athar\/v1\/quranapi\/info$/, () => ({
      data: {
        chapters,
        juzs: { references: [{ juz: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 2, verse: 141 } }] },
        pages: { references: [{ page: 1, start: { chapter: 1, verse: 1 }, end: { chapter: 1, verse: 2 } }] },
      },
    })],
    ['GET', /^\/quran-text\/v1\/1\.json$/, () => edition(verses.ar)],
    ['GET', /^\/athar\/v1\/quranapi\/editions\/[\w-]+\/1$/, (url) => ({ data: edition(editions[url.pathname.split('/')[5]]) })],
    ['GET', /^\/athar\/v1\/qurancom\/chapter_recitations\/\d+\/1$/, () => ({ data: timing })],
    ['GET', /^\/athar\/v1\/hadeeth\/categories\/list\/$/, () => ({ data: [{ id: '1', title: 'Test topic', hadeeths_count: 1, parent_id: null }] })],
    ['GET', /^\/athar\/v1\/hadeeth\/hadeeths\/list\/$/, () => ({ data: { data: [{ id: '1', title: HADITH_EN }], meta: {} } })],
    ['GET', /^\/athar\/v1\/ummah\/hadith\/collections$/, () => ({ data: { collections } })],
    ['GET', /^\/athar\/v1\/ummah\/hadith\/bukhari\/1$/, () => ({ data: narration })],
    ['GET', /^\/athar\/v1\/ummah\/hadith\/bukhari$/, () => ({ data: { hadiths: [narration] } })],
  ]
}

const tokenFor = (id) => `x.${Buffer.from(JSON.stringify({ user_id: id })).toString('base64')}.x`

/** Call before the first navigation. An API request with no fixed answer fails the test. */
export async function mockApi(page, { signedIn = false, admin = false } = {}) {
  if (signedIn || admin) {
    await page.addInitScript((token) => localStorage.setItem('access_token', token), tokenFor(user.id))
  }
  const table = answers(admin)

  await page.context().route(/^https?:/, async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    // Another host (fonts, Google, location, audio): answered here with nothing.
    if (url.host !== '127.0.0.1:4174') {
      const type = { script: 'text/javascript', stylesheet: 'text/css' }[request.resourceType()]
      return route.fulfill({ status: 200, contentType: type || 'text/plain', body: '' })
    }
    // Proxied to the live site by the dev settings.
    if (url.pathname.startsWith('/media/')) return route.fulfill({ status: 404, body: '' })
    if (!/^\/(api|athar|quran-text)\//.test(url.pathname)) return route.continue()

    const found = table.find(([method, path]) => method === request.method() && path.test(url.pathname))
    if (!found) {
      await route.abort()
      // Thrown from a route handler, this fails the running test.
      throw new Error(`Unexpected request: ${request.method()} ${url.pathname}${url.search}`)
    }
    const body = found[2](url, request)
    return body === null ? route.fulfill({ status: 204 }) : route.fulfill({ json: body })
  })
}
