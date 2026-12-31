<template>
  <!-- Pattern: Dashboard / Overview -->
  <div class="dash flex flex-wrap items-stretch bg-page text-body">
    <DashboardMenu />

    <div class="flex min-w-0 flex-[999_1_560px] flex-wrap items-stretch">
      <div class="box-border min-w-0 flex-[999_1_600px] px-[clamp(20px,2.8vw,40px)] pb-11 pt-[26px]">
        <div class="mb-[18px] flex items-center justify-between min-[800px]:hidden">
          <BrandLockup class="phone-brand" />
          <span class="flex gap-2.5">
            <ThemeToggle />
            <button type="button" class="h-11 w-11 rounded-full bg-highlight font-semibold text-on-highlight" :aria-label="t('dashboard.account')" @click="accountOpen = true">{{ initial }}</button>
          </span>
        </div>

        <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <h1 class="flex min-h-12 items-center text-[clamp(26px,2.4vw,34px)] font-medium leading-[1.2] tracking-[-0.015em] text-heading">
          {{ auth.user?.full_name ? t('dashboard.greetingName', { name: auth.user.full_name }) : t('dashboard.greeting') }}
        </h1>
        <DashboardSearch :chapters="Object.values(chapters)" :tracks="trackList.data || []" />
        </div>

        <!-- Continue: saved audio wins, then the next lesson, then the first one. -->
        <section class="hero" :aria-label="t('player.continueListening')">
          <div class="pattern-corner hero-motif" aria-hidden="true" />
          <template v-if="featured">
            <div v-if="featured.number" class="flex h-[148px] flex-[0_0_112px] items-center justify-center rounded-t-full bg-highlight text-[52px] font-medium text-on-highlight max-[799px]:hidden" aria-hidden="true">{{ featured.number }}</div>
            <div class="min-w-0 flex-[1_1_320px]">
              <p v-if="featured.context">{{ featured.context }}</p>
              <h2 class="mb-[18px] mt-1.5 text-balance text-[clamp(21px,2vw,28px)] font-medium leading-[1.25] text-white">
                <RouterLink :to="featured.to" class="inline-block min-h-11" dir="auto">{{ featured.title }}</RouterLink>
              </h2>
              <RouterLink v-if="featured.isStart" :to="featured.to" class="athar-btn-main">{{ t('dashboard.startFirst') }}</RouterLink>
              <div v-else class="flex items-center gap-[18px]">
                <button v-if="featured.audio" type="button" class="play" :aria-label="isPlaying ? t('player.pause') : t('player.play')" @click="toggle">
                  <svg width="24" height="24" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor"><path :d="isPlaying ? 'M3 2h4v14H3zM11 2h4v14h-4z' : 'M5 1.5v15l12-7.5z'" /></svg>
                </button>
                <RouterLink v-else :to="featured.to" class="play" :aria-label="t('player.openLesson')">
                  <svg width="24" height="24" viewBox="0 0 18 18" aria-hidden="true" fill="currentColor"><path d="M5 1.5v15l12-7.5z" /></svg>
                </RouterLink>
                <div v-if="featured.audio" class="min-w-0 flex-1">
                  <div v-if="listened.percent !== null" role="progressbar" :aria-label="t('dashboard.lessonProgress')" aria-valuemin="0" aria-valuemax="100" :aria-valuenow="listened.percent" class="h-2 overflow-hidden rounded bg-[#33466B]">
                    <div class="h-full bg-highlight" :style="{ width: `${listened.percent}%` }" />
                  </div>
                  <p class="mt-2 flex justify-between gap-3">
                    <span>{{ t('dashboard.minutesHeard', { n: listened.heard }) }}</span>
                    <span v-if="listened.left !== null">{{ t('dashboard.minutesLeft', { n: listened.left }) }}</span>
                  </p>
                </div>
              </div>
            </div>
          </template>
          <AtharLoader v-else-if="continueLoading" :label="t('dashboard.loading')" on-dark class="w-full !py-6" />
          <div v-else-if="progress.failed || tracksFailed" class="flex w-full flex-wrap items-center justify-between gap-4">
            <p>{{ t('dashboard.loadFailed') }}</p>
            <button type="button" class="athar-btn-secondary" @click="loadAll">{{ t('dashboard.retry') }}</button>
          </div>
          <RouterLink v-else to="/learn" class="athar-btn-main">{{ t('dashboard.browseCurriculum') }}</RouterLink>
        </section>

        <!-- Subjects, per enrolled track (a new learner sees the first track, empty) -->
        <div v-if="progress.failed || trackList.failed" class="mt-10">
          <PanelError @retry="loadAll" />
        </div>
        <!-- Each loader is as tall as what replaces it, so nothing below moves. -->
        <AtharLoader v-else-if="!trackList.data" :label="t('dashboard.loading')" class="mt-10 min-h-[310px]" />
        <template v-else>
          <p v-if="!trackList.data.length" class="mt-10">{{ t('dashboard.noTracks') }}</p>
          <section v-for="track in trackList.data" :key="track.slug" class="mt-10">
            <template v-if="track.data">
              <div class="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
                <h2 class="panel-title">
                  <RouterLink :to="{ name: 'track', params: { trackSlug: track.slug } }" class="inline-flex min-h-11 items-center text-heading" dir="auto">{{ track.data.track_title }}</RouterLink>
                </h2>
                <p>{{ t('dashboard.heardOfTotal', { done: track.data.completed_lessons, total: track.data.total_lessons }) }}</p>
              </div>
              <div v-dock="'subjects'" class="subjects mt-[30px]">
                <SunriseArch
                  v-for="s in track.data.subjects"
                  :key="s.subject_slug"
                  :to="{ name: 'subject', params: { trackSlug: track.slug, subjectSlug: s.subject_slug } }"
                  :title="s.subject_title"
                  :done="s.completed_lessons"
                  :total="s.total_lessons"
                />
              </div>
            </template>
            <PanelError v-else-if="track.failed" :message="t('dashboard.trackProgressError')" @retry="track.run" />
            <AtharLoader v-else :label="t('dashboard.loading')" />
          </section>
        </template>

        <div class="mt-[42px] flex flex-wrap gap-x-12 gap-y-[38px]">
          <section class="min-w-0 flex-[1_1_320px]">
            <h2 class="panel-title mb-3.5">{{ t('nav.quran') }}</h2>
            <AtharLoader v-if="quran.loading" :label="t('dashboard.loading')" class="min-h-[228px] !py-2" />
            <PanelError v-else-if="quran.failed" @retry="quran.run" />
            <template v-else>
              <RouterLink :to="position ? { path: '/quran', query: { surah: position.chapter, ayah: position.verse } } : '/quran'" class="flex min-h-16 items-center justify-between gap-4 rounded-full bg-highlight px-[26px] py-1.5 font-medium text-on-highlight">
                <span>{{ position ? t('dashboard.carryOn', { surah: surahName(position.chapter), ayah: `${position.chapter}:${position.verse}` }) : t('dashboard.startQuran') }}</span>
                <span v-if="position" lang="ar" dir="rtl" class="whitespace-nowrap font-arabic text-[22px] font-normal leading-loose">{{ chapters[position.chapter]?.arabicname }}</span>
              </RouterLink>
              <ul class="mt-1.5">
                <li v-for="n in SHORTCUTS" :key="n" class="border-b border-divider">
                  <RouterLink :to="{ path: '/quran', query: { surah: n } }" class="flex min-h-[52px] items-center justify-between text-heading">
                    <span class="font-medium">{{ surahName(n) }}</span>
                    <span class="text-body">{{ t('dashboard.ayat', { n: chapters[n]?.verses.length }) }}</span>
                  </RouterLink>
                </li>
              </ul>
            </template>
          </section>

          <section class="min-w-0 flex-[1_1_320px]">
            <h2 class="panel-title mb-3.5">{{ t('dashboard.memorising') }}</h2>
            <AtharLoader v-if="memorise.loading" inline :label="t('dashboard.loading')" class="min-h-[94px]" />
            <PanelError v-else-if="memorise.failed" @retry="memorise.run" />
            <template v-else>
              <div v-if="plan.length" class="flex flex-col gap-5">
                <div v-for="row in plan" :key="row.surah">
                  <p class="mb-2 flex justify-between gap-3">
                    <span class="font-medium text-heading">{{ surahName(row.surah) }}</span>
                    <span>{{ row.memorised ? t('dashboard.memorisedOf', { done: row.memorised, total: row.total }) : t('dashboard.notStarted', { n: row.total }) }}</span>
                  </p>
                  <div role="progressbar" :aria-label="surahName(row.surah)" aria-valuemin="0" :aria-valuemax="row.total" :aria-valuenow="row.memorised" class="h-3 overflow-hidden rounded-md bg-track">
                    <div class="h-full bg-progress" :style="{ width: `${(row.memorised / row.total) * 100}%` }" />
                  </div>
                </div>
              </div>
              <p v-else>{{ t('dashboard.memoriseEmpty') }}</p>
              <RouterLink :to="practise ? { path: '/quran', query: { mode: 'practice', surah: practise.surah, ayah: practise.next_ayah } } : '/quran/memorise'" class="mt-[22px] inline-flex min-h-12 items-center rounded-full border border-heading px-5 font-medium text-heading">
                {{ practise ? t('dashboard.practise', { surah: surahName(practise.surah) }) : t('dashboard.openMemorising') }}
              </RouterLink>
            </template>
          </section>
        </div>

        <section v-if="features.isEnabled('badges') && badges.earned.length" class="athar-card mt-10" aria-labelledby="badges-title">
          <h2 id="badges-title" class="panel-title mb-3">{{ t('badges.earned') }}</h2>
          <ul class="grid grid-cols-4 gap-4 sm:grid-cols-6">
            <li v-for="b in badges.earned" :key="b.id" :title="b.name" class="flex min-w-0 flex-col items-center gap-1">
              <div class="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-panel">
                <img v-if="b.icon_url" :src="b.icon_url" :alt="b.name" class="h-full w-full object-cover" />
                <i v-else class="pi pi-trophy text-warn" aria-hidden="true" />
              </div>
              <span class="line-clamp-2 text-center text-sm leading-tight">{{ b.name }}</span>
            </li>
          </ul>
        </section>
      </div>

      <aside :aria-label="t('dashboard.today')" class="box-border flex min-w-0 flex-[1_1_356px] flex-col gap-10 bg-panel px-[clamp(20px,1.8vw,26px)] pb-11 pt-[30px]">
        <section>
          <AtharLoader v-if="!prayerReady" :label="t('dashboard.loading')" class="min-h-[232px] !py-2" />
          <template v-else>
            <h2 class="panel-title">{{ t('dashboard.prayerIn', { name: t(`home.prayer.${schedule.nextId}`), time: countdown }) }}</h2>
            <p class="mb-6 mt-0.5">{{ t(locationLabelKey) }}</p>
            <ol v-dock="'subjects'" :aria-label="t('home.times.label')" class="flex items-end gap-1.5 text-sm leading-[1.35] text-heading">
              <li v-for="row in prayerRows" :key="row.id" class="dock-item min-w-0 flex-1" :class="row.isNext ? 'font-semibold' : ''">
                <div class="dock-grow sky mb-2 rounded-t-full" :class="`sky--${row.id}`" :style="{ height: row.isNext ? '104px' : '78px' }" aria-hidden="true" />
                {{ t(`home.prayer.${row.id}`) }}<br>{{ clock(row.at) }}
              </li>
            </ol>
          </template>
        </section>

        <section>
          <AtharLoader v-if="progress.loading && !progress.data" inline :label="t('dashboard.loading')" class="min-h-[136px]" />
          <PanelError v-else-if="progress.failed" @retry="loadAll" />
          <template v-else-if="progress.data">
            <h2 class="panel-title">{{ streak ? t('dashboard.daysInRow', streak) : t('dashboard.streakInvite') }}</h2>
            <p class="mb-4 mt-0.5">
              {{ weekTotal ? t('dashboard.weekLessons', { week: weekTotal, total: progress.data.total_lessons_completed }) : t('dashboard.weekQuiet') }}
            </p>
            <ol :aria-label="t('dashboard.weekLabel')" class="grid grid-cols-7 gap-1.5 text-center text-sm">
              <li v-for="day in days" :key="day.name" class="min-w-0" :class="day.today ? 'font-semibold text-heading' : ''" :aria-current="day.today ? 'date' : undefined">
                <span aria-hidden="true" class="mb-1.5 block h-9 rounded-md" :class="day.box" />
                {{ day.name }}<span class="sr-only">: {{ t('dashboard.lessonCount', day.count) }}</span>
              </li>
            </ol>
          </template>
        </section>

        <section>
          <h2 class="panel-title mb-2">{{ t('dashboard.savedHadith') }}</h2>
          <AtharLoader v-if="savedLoading" inline :label="t('dashboard.loading')" class="min-h-[74px]" />
          <PanelError v-else-if="savedError && !savedList.length" @retry="loadSaved" />
          <ul v-else-if="savedList.length">
            <li v-for="row in savedList.slice(0, 3)" :key="row.id" class="hadith-row">
              <RouterLink :to="savedRoute(row.id)" class="flex min-h-[54px] items-center py-2 font-medium text-heading">
                <span class="line-clamp-2" dir="auto">{{ row.title || t('dashboard.hadithNumber', { n: savedRoute(row.id).query.n || row.id }) }}</span>
              </RouterLink>
            </li>
          </ul>
          <template v-else>
            <p>{{ t('dashboard.savedEmpty') }}</p>
            <RouterLink to="/hadith" class="inline-flex min-h-11 items-center font-medium text-heading underline">{{ t('dashboard.openHadith') }}</RouterLink>
          </template>
        </section>
      </aside>
    </div>

    <AppDialog v-if="accountOpen" :title="t('dashboard.account')" :close-label="t('player.close')" @close="accountOpen = false">
      <div class="flex flex-col items-start gap-3">
        <LanguageSelect />
        <RouterLink v-if="auth.hasAdminAccess" to="/admin" class="inline-flex min-h-11 items-center font-medium text-heading">{{ t('nav.admin') }}</RouterLink>
        <button type="button" class="athar-btn-secondary" @click="logout">{{ t('nav.logout') }}</button>
      </div>
    </AppDialog>
  </div>
</template>

<script setup>
import { computed, h, onMounted, reactive, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { useProgressStore } from '@/stores/progress'
import { usePlayerStore } from '@/stores/player'
import { useFeaturesStore } from '@/stores/features'
import { useBadgesStore } from '@/stores/badges'
import { progressApi } from '@/api/progress'
import { curriculumApi } from '@/api/curriculum'
import { memoriseApi } from '@/api/memorise'
import { savedError, savedList, savedRoute, syncSaved } from '@/views/hadith/savedHadith.js'
import { quranApi } from '@/api/quran'
import { usePrayerTimes } from '@/composables/usePrayerTimes'
import { loadAudioDuration, loadLastLesson } from '@/utils/lessonAudio'
import AppDialog from '@/components/common/AppDialog.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import BrandLockup from '@/components/common/BrandLockup.vue'
import LanguageSelect from '@/components/common/LanguageSelect.vue'
import ThemeToggle from '@/components/common/ThemeToggle.vue'
import DashboardSearch from './DashboardSearch.vue'
import DashboardMenu from './DashboardMenu.vue'
import SunriseArch from './SunriseArch.vue'

const SHORTCUTS = [18, 36, 67]

const auth = useAuthStore()
const store = useProgressStore()
const player = usePlayerStore()
const features = useFeaturesStore()
const badges = useBadgesStore()
const router = useRouter()
const { t, locale } = useI18n()

/** One panel's data with its own loading and failure, so one bad request blanks nothing else. */
function panel(load, extra = {}) {
  const state = reactive({
    ...extra,
    loading: true,
    failed: false,
    data: null,
    async run() {
      state.loading = true
      state.failed = false
      try {
        state.data = await load()
      } catch {
        state.failed = true
      }
      state.loading = false
    },
  })
  return state
}

const PanelError = (props, { emit }) => h('div', { role: 'alert' }, [
  h('p', props.message || t('dashboard.loadFailed')),
  h('button', { type: 'button', class: 'athar-btn-secondary mt-3', onClick: () => emit('retry') }, t('dashboard.retry')),
])
PanelError.props = ['message']
PanelError.emits = ['retry']

const progress = panel(() => progressApi.getProgress())
// A new learner has no track yet: show the first published one, empty.
const trackList = panel(async () => {
  let slugs = progress.data.enrolled_tracks
  if (!slugs.length) slugs = (await curriculumApi.getTracks()).slice(0, 1).map(track => track.slug)
  const rows = slugs.map(slug => panel(() => progressApi.getTrackProgress(slug), { slug }))
  await Promise.all(rows.map(row => row.run()))
  return rows
})
const quran = panel(async () => {
  const info = await quranApi.getInfo()
  return Object.fromEntries(info.chapters.map(c => [c.chapter, c]))
})
const memorise = panel(() => memoriseApi.overview())
// syncSaved hands over hadith saved before login, then holds the account's list.
const savedLoading = ref(true)
async function loadSaved() {
  savedError.value = false
  savedLoading.value = true
  await syncSaved()
  savedLoading.value = false
}

async function loadAll() {
  await progress.run()
  if (!progress.failed) await trackList.run()
}

// A lesson finished while the learner is here (the mini player) updates the figures.
watch(() => store.totalCompleted, loadAll)

/* Continue listening */
const last = computed(() => {
  void player.listenVersion
  return loadLastLesson()
})
const next = computed(() => progress.data?.continue_learning)
const neverStarted = computed(() => progress.data?.total_lessons_completed === 0 && !next.value)
const firstSubject = computed(() => {
  if (!neverStarted.value) return null
  const track = trackList.data?.[0]
  return track?.data?.subjects.find(s => s.total_lessons > 0)?.subject_slug
})
const subjectSlug = computed(() => last.value?.subjectSlug || next.value?.subject_slug || firstSubject.value || '')

// Only adds the lesson's number and subject name; without it the card still works.
const subject = ref(null)
watch(subjectSlug, async (slug) => {
  subject.value = null
  if (!slug) return
  try {
    const data = await curriculumApi.getSubject(slug)
    if (slug === subjectSlug.value) subject.value = data
  } catch { /* the card shows without them */ }
}, { immediate: true })

const featured = computed(() => {
  const audio = last.value
  const lessons = subject.value?.lessons || []
  const slug = audio?.slug || next.value?.lesson_slug || (neverStarted.value ? lessons[0]?.slug : null)
  if (!slug) return null
  const at = lessons.findIndex(l => l.slug === slug)
  const name = subject.value?.title || next.value?.subject_title || ''
  let context = name
  if (at >= 0) context = t('dashboard.lessonOf', { subject: name, n: at + 1, total: lessons.length })
  if (audio?.speaker) context = context
    ? t('dashboard.withSpeaker', { context, speaker: audio.speaker })
    : audio.speaker
  return {
    audio,
    context,
    number: at >= 0 ? at + 1 : 0,
    title: audio?.title || next.value?.lesson_title || lessons[at]?.title,
    to: { name: 'lesson', params: { lessonSlug: slug } },
    isStart: !audio && neverStarted.value,
  }
})

const tracksFailed = computed(() => trackList.failed || trackList.data?.[0]?.failed)
const continueLoading = computed(() => (
  !progress.data ? progress.loading : neverStarted.value && !tracksFailed.value && (!trackList.data || !!subjectSlug.value && !subject.value)
))

const isPlaying = computed(() => !!last.value && player.current?.url === last.value.url && player.playing)

const listened = computed(() => {
  const item = last.value
  const live = player.current?.url === item.url && player.duration > 0
  const position = live ? player.position : item.position
  const duration = live ? player.duration : loadAudioDuration(item.url)
  return {
    heard: Math.round(position / 60),
    left: duration ? Math.max(0, Math.round((duration - position) / 60)) : null,
    percent: duration ? Math.min(100, Math.round((position / duration) * 100)) : null,
  }
})

function toggle() {
  const item = last.value
  if (player.current?.url === item.url) player.toggle()
  else player.playQueue([item], 0)
}

/* Quran and memorising */
const chapters = computed(() => quran.data || {})
const surahName = n => chapters.value[n]?.name || t('dashboard.surahNumber', { n })
const position = computed(() => progress.data?.quran_position)
const plan = computed(() => {
  const rows = memorise.data?.surahs || []
  return [...rows.filter(r => r.next_ayah), ...rows.filter(r => !r.next_ayah)].slice(0, 3)
})
const practise = computed(() => plan.value.find(r => r.next_ayah))

/* Days in a row */
const streak = computed(() => progress.data?.current_streak_days || 0)
const week = computed(() => progress.data?.week || [0, 0, 0, 0, 0, 0, 0])
const weekTotal = computed(() => week.value.reduce((sum, n) => sum + n, 0))
const days = computed(() => {
  const today = (new Date().getDay() + 6) % 7
  // Arabic has no short weekday names, and the full ones do not fit seven across.
  const format = new Intl.DateTimeFormat(locale.value, { weekday: locale.value === 'ar' ? 'narrow' : 'short' })
  return week.value.map((count, i) => {
    let box = i === today ? 'border-2 border-highlight' : 'border border-field'
    if (count) box = i === today ? 'bg-highlight' : 'bg-memorised'
    // 2024-01-01 was a Monday.
    return { name: format.format(new Date(2024, 0, 1 + i)), count, today: i === today, box }
  })
})

/* Next prayer */
const { ready: prayerReady, schedule, prayerRows, countdownMs, locationLabelKey, timezone } = usePrayerTimes()
const countdown = computed(() => {
  const minutes = Math.ceil(countdownMs.value / 60000)
  const hours = Math.floor(minutes / 60)
  return hours ? t('dashboard.hoursMinutes', { h: hours, m: minutes % 60 }) : t('dashboard.minutes', { m: minutes })
})
// The arches are narrow, so the time is shown without AM/PM.
const clock = at => new Intl.DateTimeFormat(undefined, { timeZone: timezone.value, hour: 'numeric', minute: '2-digit' })
  .formatToParts(at).filter(part => part.type !== 'dayPeriod').map(part => part.value).join('').trim()

/* Account */
const accountOpen = ref(false)
const initial = computed(() => (auth.user?.full_name || auth.user?.email || 'A').trim().charAt(0).toUpperCase())
function logout() {
  accountOpen.value = false
  auth.logout()
  syncSaved()
  router.push('/')
}

onMounted(() => {
  loadAll()
  quran.run()
  memorise.run()
  loadSaved()
  if (features.isEnabled('badges')) badges.fetchEarned(true)
})
</script>

<style scoped>
.dash { min-height: 100vh; font-size: 16px; line-height: 1.55; }
.phone-brand { font-size: 18px; }
.phone-brand :deep(svg) { width: 32px; height: 32px; }
.panel-title { font-size: 24px; font-weight: 500; line-height: 1.3; color: rgb(var(--heading)); }
.hero { position: relative; min-height: 190px; isolation: isolate; display: flex; flex-wrap: wrap; align-items: center; gap: 22px 34px; margin-top: 26px; overflow: hidden; border-radius: 16px; padding: clamp(22px, 2.4vw, 34px); background: rgb(var(--band)); color: rgb(var(--on-band)); }
.hero-motif { position: absolute; z-index: -1; right: 0; top: 0; width: 126px; height: 124px; transform: scaleY(-1); }
[dir='rtl'] .hero-motif { right: auto; left: 0; transform: scale(-1); }
@media (min-width: 800px) { .hero { min-height: 216px; } }
@media (max-width: 1100px) { .hero-motif { display: none; } }
.play { display: flex; flex: 0 0 60px; height: 60px; align-items: center; justify-content: center; border-radius: 50%; background: #fff; color: #061238; }
.subjects { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 22px clamp(12px, 1.6vw, 22px); }
@media (max-width: 599px) { .subjects { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
.hadith-row { border-bottom: 1px solid #C9D3E3; }
[data-theme='dark'] .hadith-row { border-bottom-color: #2C3B6E; }
.sky--fajr { background: linear-gradient(#14215A 0%, #5A5FA6 46%, #EE8F7C 74%, #FFD79A 86%, #061238 86%); }
.sky--dhuhr { background: linear-gradient(#4F8FC4 0%, #CFE6F2 86%, #64BFAE 86%); }
.sky--asr { background: linear-gradient(#7DB6CF 0%, #F6DDA0 52%, #FDB93F 86%, #3F8F80 86%); }
.sky--maghrib { background: linear-gradient(#3B2C6B 0%, #D9485A 50%, #FDB05A 86%, #3A1238 86%); }
.sky--isha { background: linear-gradient(#061238 0%, #2B4483 86%, #020A24 86%); }
</style>
