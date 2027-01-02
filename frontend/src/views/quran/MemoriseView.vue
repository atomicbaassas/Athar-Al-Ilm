<template>
  <!-- Pattern: detail with side panel -->
  <div class="memorise overflow-x-clip">
    <PageHeader class="quran-band" :title="t('quran.experience.memorise')">
      <template #tabs>
        <QuranTabs active="memorise" />
      </template>
    </PageHeader>

    <PageShell class="!pb-[72px] !pt-[38px]">
      <!-- Nothing about the account is prerendered. -->
      <template v-if="ready">
        <div v-if="!signedIn">
          <p>{{ t('memorise.signedOut') }}</p>
          <div class="mt-5 flex flex-wrap gap-3">
            <RouterLink :to="{ name: 'login', query: BACK }" class="athar-btn-primary no-underline">{{ t('nav.login') }}</RouterLink>
            <RouterLink :to="{ name: 'register', query: BACK }" class="athar-btn-secondary no-underline">{{ t('nav.getStarted') }}</RouterLink>
          </div>
        </div>

        <AtharLoader v-else-if="loading" :label="t('memorise.loading')" />
        <div v-else-if="loadError" role="alert">
          <p class="rounded-control bg-danger-bg px-6 py-4 text-danger">{{ t('memorise.loadError') }}</p>
          <button type="button" class="athar-btn-secondary mt-4" @click="load">{{ t('memorise.retry') }}</button>
        </div>

        <div v-else class="flex flex-wrap items-start gap-x-12 gap-y-8">
          <!-- Detail first in DOM so phones get the current record immediately above the surah list. -->
          <section class="order-1 min-w-0 flex-[1_1_100%] lg:order-2 lg:flex-[2.6_1_520px]">
            <div class="mb-5 flex flex-wrap items-end gap-3 lg:hidden">
              <label class="min-w-0 flex-1 text-xs font-medium text-body">
                <span class="mb-1 block">{{ t('quran.memoriseChoose') }}</span>
                <select
                  class="athar-control min-h-11 text-sm"
                  :value="selected || ''"
                  @change="select(Number($event.target.value))"
                >
                  <option v-for="s in rows" :key="s.surah" :value="s.surah">{{ s.surah }}. {{ nameOf(s.surah) }}</option>
                </select>
              </label>
              <button type="button" class="athar-btn-secondary px-4" @click="openAdd">
                {{ t('memorise.addSurah') }}
              </button>
            </div>

            <p v-if="saveError" class="mb-4 rounded-control bg-danger-bg px-6 py-4 text-danger" role="alert">{{ saveError }}</p>

            <EmptyState v-if="!selected" :title="t('memorise.emptyTitle')" :description="t('memorise.emptyText')" />
            <template v-else-if="detailError">
              <p role="alert" class="rounded-control bg-danger-bg px-6 py-4 text-danger">{{ t('memorise.loadError') }}</p>
              <button type="button" class="athar-btn-secondary mt-4" @click="select(selected)">{{ t('memorise.retry') }}</button>
            </template>
            <AtharLoader v-else-if="!current" :label="t('memorise.loading')" />
            <template v-else>
              <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                <div>
                  <h2 class="text-2xl font-medium leading-tight text-heading"><bdi>{{ name }}</bdi></h2>
                  <p class="mt-1 text-sm text-body">{{ t('memorise.progress', { done: current.memorised, total: current.total, review: current.review }) }}</p>
                </div>
                <div class="flex flex-wrap items-center gap-2.5">
                  <RouterLink :to="practiceTo" class="athar-btn-main !min-h-11 !px-5 text-sm no-underline">
                    {{ nextAyah ? t('memorise.practise', { ayah: nextAyah }) : t('memorise.reviewSurah') }}
                  </RouterLink>
                  <RouterLink v-if="nextAyah" :to="reviewTo" class="athar-btn-secondary !min-h-11 !px-4 text-sm no-underline">
                    {{ t('memorise.reviewSurah') }}
                  </RouterLink>
                </div>
              </div>

              <div v-if="due.length" class="mt-5 rounded-control border border-divider bg-panel px-4 py-3">
                <h3 class="text-sm font-medium text-heading">{{ t('memorise.dueTitle') }}</h3>
                <ul class="-mx-1 mt-1 flex max-h-40 flex-wrap gap-2 overflow-y-auto p-1">
                  <li v-for="n in due" :key="n">
                    <button type="button" class="athar-chip" :aria-label="t('memorise.stillKnowAyah', { ayah: n })" @click="stillKnow(n)">
                      {{ t('memorise.ayah', { ayah: n }) }}
                    </button>
                  </li>
                </ul>
              </div>

              <ol ref="grid" class="ayah-grid mt-5 grid gap-3" :aria-label="t('memorise.ayatOf', { name })">
                <li v-for="a in ayat" :key="a.n">
                  <button
                    type="button"
                    class="ayah"
                    :class="`ayah--${a.state}`"
                    :data-ayah="a.n"
                    :aria-label="ayahLabel(a.n, a.state)"
                    @click="change(a.n, NEXT_STATE[a.state])"
                  >
                    {{ a.n }}
                  </button>
                </li>
              </ol>

              <ul class="mt-5 flex flex-wrap gap-x-6 gap-y-2 text-xs text-body">
                <li v-for="state in ['memorised', 'review', 'new']" :key="state" class="flex items-center gap-2">
                  <span class="swatch" :class="`ayah--${state}`" aria-hidden="true" />
                  {{ t(`memorise.legend.${state}`) }}
                </li>
              </ul>

              <div class="mt-8 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-card bg-panel px-4 py-4">
                <div>
                  <h3 class="text-xl font-medium text-heading">{{ t('memorise.goal') }}</h3>
                  <p class="mt-0.5 text-sm text-body">{{ finish }}</p>
                </div>
                <div role="group" :aria-label="t('memorise.goalGroup')" class="flex flex-wrap gap-2">
                  <button
                    v-for="g in GOALS"
                    :key="g"
                    type="button"
                    class="athar-chip min-w-12"
                    :class="{ 'athar-chip--on': record.goal.value === g }"
                    :aria-pressed="record.goal.value === g ? 'true' : 'false'"
                    @click="pickGoal(g)"
                  >
                    {{ g }}
                  </button>
                </div>
              </div>

              <div class="mt-8 border-t border-divider pt-4">
                <p class="text-sm text-body">{{ t('memorise.notice') }}</p>
                <button type="button" class="mt-2 min-h-11 font-medium text-danger underline underline-offset-4" @click="removing = true">
                  {{ t('memorise.remove', { name }) }}
                </button>
              </div>
            </template>
          </section>

          <section class="order-2 min-w-0 flex-[1_1_100%] lg:order-1 lg:flex-[0_1_290px]">
            <h2 class="mb-4 text-xl font-medium text-heading">{{ t('memorise.yourSurahs') }}</h2>
            <ul>
              <li v-for="s in rows" :key="s.surah">
                <button
                  type="button"
                  class="surah-card"
                  :class="s.surah === selected ? 'surah-card--active' : 'border-b border-divider'"
                  :aria-current="s.surah === selected ? 'true' : undefined"
                  @click="select(s.surah)"
                >
                  <span class="mb-2.5 flex justify-between gap-3 text-sm" :class="{ 'font-medium': s.surah === selected }">
                    <bdi class="font-medium text-heading">{{ nameOf(s.surah) }}</bdi>
                    <span class="text-body">{{ s.memorised ? t('memorise.ofTotal', { done: s.memorised, total: s.total }) : t('memorise.notStarted') }}</span>
                  </span>
                  <ProgressBar
                    :value="s.total ? (s.memorised / s.total) * 100 : 0"
                    :label="s.memorised ? t('memorise.ofTotal', { done: s.memorised, total: s.total }) : t('memorise.notStarted')"
                  />
                </button>
              </li>
            </ul>
            <button type="button" class="athar-btn-secondary mt-4 w-full" @click="openAdd">
              {{ t('memorise.addSurah') }}
            </button>
          </section>
        </div>
      </template>
      <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>
    </PageShell>

    <AppDialog v-if="adding" :title="t('memorise.addSurah')" :close-label="t('memorise.close')" @close="adding = false">
      <p v-if="listError" role="alert" class="mb-3 text-danger">{{ listError }}</p>
      <SearchBox v-model="query" :label="t('memorise.search')" />
      <ul class="mt-3 max-h-[50vh] overflow-y-auto p-1">
        <li v-for="s in matches" :key="s.chapter" class="border-b border-divider">
          <button
            type="button"
            class="flex min-h-[52px] w-full items-center gap-3 text-start text-heading disabled:text-faint"
            :disabled="added.has(s.chapter)"
            @click="addSurah(s.chapter)"
          >
            <span class="w-9 shrink-0 tabular-nums">{{ s.chapter }}</span>
            <bdi class="min-w-0 flex-1 truncate font-medium">{{ surahTitle(s, locale) }}</bdi>
            <span v-if="added.has(s.chapter)">{{ t('memorise.added') }}</span>
          </button>
        </li>
        <li v-if="!matches.length" class="py-4 text-faint">{{ t('quran.noSurahMatch') }}</li>
      </ul>
    </AppDialog>

    <AppDialog v-if="removing" :title="t('memorise.remove', { name })" :close-label="t('memorise.close')" @close="removing = false">
      <p v-if="listError" role="alert" class="mb-3 text-danger">{{ listError }}</p>
      <p>{{ t('memorise.removeText') }}</p>
      <template #actions>
        <button type="button" class="athar-btn-secondary" @click="removing = false">{{ t('memorise.cancel') }}</button>
        <button type="button" class="athar-btn-danger" @click="removeSurah">{{ t('memorise.removeConfirm') }}</button>
      </template>
    </AppDialog>
  </div>
</template>

<script setup>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { useI18n } from 'vue-i18n'
import { RouterLink, useRoute } from 'vue-router'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import { useAuthStore } from '@/stores/auth'
import { memoriseApi } from '@/api/memorise'
import { quranApi, surahTitle } from '@/api/quran'
import AppDialog from '@/components/common/AppDialog.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import ProgressBar from '@/components/common/ProgressBar.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import QuranTabs from './QuranTabs.vue'
import { daysLeft, NEXT_STATE, useMemoriseRecord } from './MemoriseRecord'

const GOALS = [1, 2, 3, 5]
const BACK = { redirect: '/quran/memorise' }

const { t, locale } = useI18n({ useScope: 'global' })
const route = useRoute()
const auth = useAuthStore()

useSeo(() => ({
  title: t('memorise.title'),
  description: t('memorise.subtitle'),
  url: `${SEO_ORIGIN}/quran/memorise`,
}))

const ready = ref(false)
const signedIn = computed(() => auth.isLoggedIn)
const loading = ref(true)
const loadError = ref(false)
const detailError = ref(false)
const saveError = ref('')
const listError = ref('')
const announcement = ref('')
const chapters = ref([])
const selected = ref(null)
const adding = ref(false)
const removing = ref(false)
const query = ref('')
const grid = ref(null)

const record = useMemoriseRecord((change) => {
  saveError.value = change.goal ? t('memorise.goalError') : t('memorise.saveError', { ayah: change.ayah })
})

const nameOf = (n) => surahTitle(chapters.value.find((c) => c.chapter === n), locale.value) || String(n)
const name = computed(() => nameOf(selected.value))
const rows = computed(() => (record.overview.value?.surahs || []).map((s) => record.summary(s.surah)))
const current = computed(() => (record.details[selected.value] ? record.summary(selected.value) : null))
const ayat = computed(() => {
  const marks = record.marksOf(selected.value)
  return Array.from({ length: current.value?.total || 0 }, (_, i) => ({ n: i + 1, state: marks[i + 1] || 'new' }))
})
const due = computed(() => ayat.value.filter((a) => a.state === 'review').map((a) => a.n))
const nextAyah = computed(() => ayat.value.find((a) => a.state === 'new')?.n)

const practiceTo = computed(() => ({
  path: '/quran',
  query: {
    tab: 'practice',
    surah: String(selected.value),
    ayah: String(nextAyah.value || due.value[0] || 1),
  },
}))

const reviewTo = computed(() => ({
  path: '/quran',
  query: {
    tab: 'practice',
    surah: String(selected.value),
    ayah: String(due.value[0] || 1),
  },
}))

const finish = computed(() => {
  const { total, memorised } = current.value
  if (memorised === total) return t('memorise.complete', { name: name.value })
  const goal = record.goal.value
  const days = daysLeft(total, memorised, goal)
  return t('memorise.finish', { ayat: t('memorise.newAyat', goal), name: name.value, days: t('memorise.days', days) })
})

const ayahLabel = (ayah, state) => t('memorise.ayahState', { ayah, state: t(`memorise.state.${state}`) })

function change(ayah, state) {
  saveError.value = ''
  record.mark(selected.value, ayah, state)
  announcement.value = ayahLabel(ayah, state)
}

async function stillKnow(ayah) {
  change(ayah, 'memorised')
  // Its button is gone now; keep the keyboard on the same ayah.
  await nextTick()
  grid.value?.querySelector(`[data-ayah="${ayah}"]`)?.focus()
}

function pickGoal(goal) {
  if (goal === record.goal.value) return
  saveError.value = ''
  record.setGoal(goal)
}

watch(() => record.goal.value, () => {
  if (current.value) announcement.value = finish.value
})

async function select(surah) {
  selected.value = surah
  detailError.value = false
  saveError.value = ''
  if (!surah || record.details[surah]) return
  try {
    record.details[surah] = await memoriseApi.surah(surah)
  } catch {
    if (selected.value === surah) detailError.value = true
  }
}

const added = computed(() => new Set(rows.value.map((s) => s.surah)))
// Doubled letters are dropped so "Fatiha" finds "Faatiha".
const plain = (text) => String(text || '').toLowerCase().replace(/[\s'’`-]/g, '').replace(/([a-z])\1+/g, '$1')
const matches = computed(() => chapters.value.filter((c) => (
  [c.chapter, c.name, c.englishname, c.arabicname].some((v) => plain(v).includes(plain(query.value)))
)))

function openAdd() {
  query.value = ''
  listError.value = ''
  adding.value = true
}

async function addSurah(surah) {
  listError.value = ''
  try {
    record.overview.value = await memoriseApi.addSurah(surah)
    adding.value = false
    select(surah)
  } catch {
    listError.value = t('memorise.listError')
  }
}

async function removeSurah() {
  listError.value = ''
  try {
    record.overview.value = await memoriseApi.removeSurah(selected.value)
    removing.value = false
    select(record.overview.value.surahs[0]?.surah ?? null)
  } catch {
    listError.value = t('memorise.listError')
  }
}

watch(removing, () => { listError.value = '' })

async function load() {
  loading.value = true
  loadError.value = false
  try {
    const [overview, info] = await Promise.all([memoriseApi.overview(), quranApi.getInfo()])
    record.overview.value = overview
    chapters.value = info.chapters || []
    const asked = Number(route.query.surah)
    const surahs = overview.surahs.map((s) => s.surah)
    select(surahs.includes(asked) ? asked : surahs[0] ?? null)
  } catch {
    loadError.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => {
  ready.value = true
  if (signedIn.value) load()
})
</script>

<style scoped>
@reference '../../assets/main.css';
.surah-card {
  @apply block w-full rounded-control px-4 py-3.5 text-start transition-colors;
  border-inline-start: 3px solid transparent;
}
.surah-card--active {
  background: rgb(var(--panel) / 0.7);
  border-inline-start-color: rgb(var(--highlight));
}
.surah-card:hover {
  background-color: rgb(var(--panel) / 0.55);
}
.ayah-grid {
  grid-template-columns: repeat(auto-fill, minmax(62px, 1fr));
}
.ayah {
  @apply h-[76px] min-h-11 w-full rounded-t-full pt-3 text-lg font-medium transition-colors;
  border-width: 1px;
  border-style: solid;
}
.ayah--new {
  @apply bg-card text-heading;
  border-color: rgb(var(--field));
}
.ayah--memorised {
  @apply border-memorised bg-memorised text-white;
}
.ayah--review {
  @apply border-highlight bg-highlight text-on-highlight;
}
.swatch {
  width: 16px;
  height: 20px;
  @apply rounded-t-control;
  border-width: 1px;
  border-style: solid;
}
@media (hover: hover) {
  .ayah:hover {
    border-color: rgb(var(--heading));
  }
}
.ayah:active {
  opacity: 0.88;
}
</style>
