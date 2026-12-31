<template>
  <!-- Pattern: detail with side panel -->
  <div class="memorise overflow-x-clip">
    <PageHeader :title="t('quran.title')" :description="t('memorise.subtitle')">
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
          <p class="rounded-lg bg-danger-bg px-6 py-4 text-danger">{{ t('memorise.loadError') }}</p>
          <button type="button" class="athar-btn-secondary mt-4" @click="load">{{ t('memorise.retry') }}</button>
        </div>

        <div v-else class="flex flex-wrap items-start gap-x-16 gap-y-11">
          <section class="min-w-0 flex-[1_1_290px]">
            <h2 class="mb-4 text-[22px] font-medium text-heading">{{ t('memorise.yourSurahs') }}</h2>
            <ul>
              <li v-for="s in rows" :key="s.surah">
                <button
                  type="button"
                  class="surah-card"
                  :class="s.surah === selected ? 'surah-card--on' : 'border-b border-divider'"
                  :aria-current="s.surah === selected ? 'true' : undefined"
                  @click="select(s.surah)"
                >
                  <span class="mb-2.5 flex justify-between gap-3" :class="{ 'font-medium': s.surah === selected }">
                    <bdi class="font-medium" :class="{ 'text-heading': s.surah !== selected }">{{ nameOf(s.surah) }}</bdi>
                    <span>{{ s.memorised ? t('memorise.ofTotal', { done: s.memorised, total: s.total }) : t('memorise.notStarted') }}</span>
                  </span>
                  <span class="surah-track" aria-hidden="true">
                    <span class="surah-fill" :style="{ width: `${(s.memorised / s.total) * 100}%` }" />
                  </span>
                </button>
              </li>
            </ul>
            <button type="button" class="outline-pill mt-5 min-h-[52px] w-full bg-page text-heading" @click="openAdd">
              {{ t('memorise.addSurah') }}
            </button>
          </section>

          <section class="min-w-0 flex-[2.6_1_520px]">
            <p v-if="saveError" class="mb-4 rounded-lg bg-danger-bg px-6 py-4 text-danger" role="alert">{{ saveError }}</p>

            <EmptyState v-if="!selected" :title="t('memorise.emptyTitle')" :description="t('memorise.emptyText')" />
            <template v-else-if="detailError">
              <p role="alert" class="rounded-lg bg-danger-bg px-6 py-4 text-danger">{{ t('memorise.loadError') }}</p>
              <button type="button" class="athar-btn-secondary mt-4" @click="select(selected)">{{ t('memorise.retry') }}</button>
            </template>
            <AtharLoader v-else-if="!current" :label="t('memorise.loading')" />
            <template v-else>
              <div class="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
                <div>
                  <h2 class="text-[30px] font-medium leading-tight text-heading"><bdi>{{ name }}</bdi></h2>
                  <p class="mt-1">{{ t('memorise.progress', { done: current.memorised, total: current.total, review: current.review }) }}</p>
                </div>
                <RouterLink :to="practiceTo" class="athar-btn-primary no-underline" @click="preparePractice">
                  {{ nextAyah ? t('memorise.practise', { ayah: nextAyah }) : t('memorise.reviewSurah') }}
                </RouterLink>
              </div>

              <ol ref="grid" class="mt-[26px] grid grid-cols-[repeat(auto-fill,minmax(66px,1fr))] gap-3" :aria-label="t('memorise.ayatOf', { name })">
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

              <ul class="mt-5 flex flex-wrap gap-x-7 gap-y-2">
                <li v-for="state in ['memorised', 'review', 'new']" :key="state" class="flex items-center gap-2.5">
                  <span class="swatch" :class="`ayah--${state}`" aria-hidden="true" />
                  {{ t(`memorise.legend.${state}`) }}
                </li>
              </ul>

              <div v-if="due.length" class="mt-6">
                <h3 class="font-medium text-heading">{{ t('memorise.dueTitle') }}</h3>
                <ul class="-mx-1 mt-1 flex max-h-40 flex-wrap gap-2 overflow-y-auto p-1">
                  <li v-for="n in due" :key="n">
                    <button type="button" class="athar-chip" :aria-label="t('memorise.stillKnowAyah', { ayah: n })" @click="stillKnow(n)">
                      {{ t('memorise.ayah', { ayah: n }) }}
                    </button>
                  </li>
                </ul>
              </div>

              <div class="mt-[34px] flex flex-wrap items-center justify-between gap-x-8 gap-y-4 rounded-[10px] bg-panel px-[26px] py-6">
                <div>
                  <h3 class="text-[20px] font-medium text-heading">{{ t('memorise.goal') }}</h3>
                  <p class="mt-0.5">{{ finish }}</p>
                </div>
                <div role="group" :aria-label="t('memorise.goalGroup')" class="flex gap-2">
                  <button
                    v-for="g in GOALS"
                    :key="g"
                    type="button"
                    class="outline-pill min-h-12 min-w-14"
                    :class="record.goal.value === g ? 'bg-navy text-on-navy' : 'bg-panel text-heading'"
                    :aria-pressed="record.goal.value === g ? 'true' : 'false'"
                    @click="pickGoal(g)"
                  >
                    {{ g }}
                  </button>
                </div>
              </div>

              <p class="mt-5">{{ t('memorise.notice') }}</p>
              <button type="button" class="mt-2 min-h-11 font-medium text-heading underline underline-offset-4" @click="removing = true">
                {{ t('memorise.remove', { name }) }}
              </button>
            </template>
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
            <bdi class="min-w-0 flex-1 truncate font-medium">{{ s.name || s.englishname }}</bdi>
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
        <button type="button" class="athar-btn-primary" @click="removeSurah">{{ t('memorise.removeConfirm') }}</button>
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
import { modesForExperience, quranApi, saveExperience, saveModes } from '@/api/quran'
import AppDialog from '@/components/common/AppDialog.vue'
import AtharLoader from '@/components/common/AtharLoader.vue'
import EmptyState from '@/components/common/EmptyState.vue'
import PageHeader from '@/components/common/PageHeader.vue'
import PageShell from '@/components/common/PageShell.vue'
import SearchBox from '@/components/common/SearchBox.vue'
import QuranTabs from './QuranTabs.vue'
import { daysLeft, NEXT_STATE, useMemoriseRecord } from './MemoriseRecord'

const GOALS = [1, 2, 3, 5]
const BACK = { redirect: '/quran/memorise' }

const { t } = useI18n({ useScope: 'global' })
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

const nameOf = (n) => chapters.value.find((c) => c.chapter === n)?.name || String(n)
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
  query: { surah: selected.value, ayah: nextAyah.value || due.value[0] || 1 },
}))

function preparePractice() {
  saveExperience('practice')
  saveModes(modesForExperience('practice'))
}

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
.memorise {
  --strong: var(--heading);
}
:global([data-theme='dark'] .memorise) {
  --strong: 111 130 188; /* #6F82BC: the design's softer line in dark */
}
.outline-pill {
  @apply rounded-full font-medium;
  border: 1px solid rgb(var(--strong));
}
.surah-card {
  @apply block w-full px-5 py-[18px] text-start;
  transform-origin: 50% 50%;
  transition: transform 0.2s cubic-bezier(0.3, 1.5, 0.5, 1);
}
.surah-card--on {
  @apply rounded-[10px] bg-highlight text-on-highlight;
}
.surah-track {
  @apply block h-2.5 overflow-hidden rounded-[5px] bg-track;
}
.surah-fill {
  @apply block h-full bg-progress;
}
.surah-card--on .surah-track {
  background: #ffe3ae; /* the empty part on marigold, both modes */
}
.surah-card--on .surah-fill {
  background: #061238;
}
.ayah {
  @apply h-[82px] w-full rounded-t-full pt-3.5 text-[18px] font-medium;
  position: relative;
  border-width: 1px;
  border-style: solid;
  transform-origin: 50% 100%;
  transition: transform 0.2s cubic-bezier(0.3, 1.5, 0.5, 1), box-shadow 0.2s ease;
}
.ayah--new {
  @apply bg-page text-heading;
  border-color: #6f86a6;
}
.ayah--memorised {
  @apply border-memorised bg-memorised text-white;
}
.ayah--review {
  @apply border-highlight bg-highlight text-on-highlight;
}
.swatch {
  width: 18px;
  height: 22px;
  border-radius: 9px 9px 0 0;
  border-width: 1px;
  border-style: solid;
}
@media (hover: hover) {
  .surah-card:hover {
    transform: scale(1.04);
  }
  .ayah:hover {
    transform: scale(1.14);
    z-index: 1;
    box-shadow: 0 6px 14px rgba(8, 20, 50, 0.22);
  }
}
.ayah:focus-visible {
  transform: scale(1.14);
  z-index: 1;
}
.ayah:active {
  transform: scale(1.04);
}
@media (prefers-reduced-motion: reduce) {
  .surah-card,
  .ayah {
    transition: none;
  }
  .surah-card:hover,
  .ayah:hover,
  .ayah:focus-visible,
  .ayah:active {
    transform: none;
  }
}
</style>
