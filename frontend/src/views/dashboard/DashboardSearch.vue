<!-- One box over what the dashboard knows: subjects, lessons and surahs answer here, hadith on its own page. -->
<template>
  <div role="search" class="search relative min-w-0 max-w-[360px] flex-[1_1_300px] max-[799px]:max-w-none" @keydown.esc="text = ''" @focusin="loadLessons">
    <SearchBox v-model="text" :label="t('dashboard.search')" :placeholder="t('dashboard.searchPlaceholder')" />
    <ul v-if="words" :aria-label="t('dashboard.searchResults')" class="absolute inset-x-0 top-full z-20 mt-2 max-h-[60vh] overflow-y-auto rounded-lg border border-field bg-card py-1.5 text-heading">
      <li v-for="row in rows" :key="row.key">
        <RouterLink :to="row.to" class="flex min-h-12 items-center justify-between gap-4 px-4 py-2 hover:bg-panel focus-visible:bg-panel">
          <span class="min-w-0 break-words font-medium" dir="auto">{{ row.title }}</span>
          <span v-if="row.kind" class="shrink-0 text-body">{{ row.kind }}</span>
        </RouterLink>
      </li>
      <li v-if="partial" class="px-4 py-2 text-body" role="status">{{ t('dashboard.searchPartial') }}</li>
    </ul>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import SearchBox from '@/components/common/SearchBox.vue'
import { curriculumApi } from '@/api/curriculum'
import { matches, normalizeForSearch } from '@/views/hadith/hadithSearch'

const props = defineProps({
  chapters: { type: Array, required: true },
  tracks: { type: Array, required: true },
})
const { t } = useI18n()

const text = ref('')
const words = computed(() => text.value.trim())
const lessons = ref([])
const partial = ref(false)
let loadedFor = ''

// Lesson titles are fetched when the box is first used, not on every visit.
async function loadLessons() {
  const slugs = subjects.value.map(s => s.subject_slug)
  if (!slugs.length || loadedFor === slugs.join()) return
  loadedFor = slugs.join()
  const found = await Promise.allSettled(slugs.map(curriculumApi.getSubject))
  lessons.value = found.flatMap(r => r.value?.lessons || [])
  partial.value = found.some(r => r.status === 'rejected')
  if (partial.value) loadedFor = '' // tried again on the next focus
}

const has = title => matches(normalizeForSearch(title), words.value)
const subjects = computed(() => props.tracks.flatMap(track => (track.data?.subjects || []).map(s => ({ ...s, track: track.slug }))))
const rows = computed(() => [
  ...subjects.value.filter(s => has(s.subject_title)).slice(0, 3)
    .map(s => ({ key: `t${s.subject_slug}`, title: s.subject_title, kind: t('dashboard.searchSubject'), to: { name: 'subject', params: { trackSlug: s.track, subjectSlug: s.subject_slug } } })),
  ...props.chapters.filter(c => String(c.chapter) === words.value || has(`${c.name} ${c.englishname} ${c.arabicname}`)).slice(0, 4)
    .map(c => ({ key: `s${c.chapter}`, title: c.name, kind: t('dashboard.searchSurah'), to: { path: '/quran', query: { surah: c.chapter } } })),
  ...lessons.value.filter(l => has(l.title)).slice(0, 6)
    .map(l => ({ key: l.slug, title: l.title, kind: t('dashboard.searchLesson'), to: { name: 'lesson', params: { lessonSlug: l.slug } } })),
  { key: 'hadith', title: t('dashboard.searchHadith', { text: words.value }), to: { path: '/hadith', query: { q: words.value } } },
])
</script>

<style scoped>
.search :deep(label) { min-height: 48px; }
</style>
