<template>
  <!-- Pattern: Marketing — home -->
  <div class="overflow-x-hidden">
    <HomeHero ref="hero" :prayer="prayer" @prayer="(i) => (prayer = i)" @progress="(i, part) => times?.paint(i, part)" />
    <PrayerTimesCard ref="times" :prayer="prayer" @pick="pick" @next="onNext" />
    <QuranSample />
    <LearnSection :tracks="tracks" :failed="tracksFailed" />
    <HadithShelf />
    <SourcesSection :tracks="tracks" />
    <RoadmapSection />
    <JoinSection />
    <AppFooter>
      © {{ new Date().getFullYear() }} Athar Al 'Ilm. {{ t('home.footer.madeBy') }}
      {{ t('home.footer.developedBy') }}
      <a href="https://aionexus.co.tz" target="_blank" rel="noopener noreferrer" class="text-white underline">AIO Nexus Solutions</a>.
    </AppFooter>
  </div>
</template>

<script setup>
import { onMounted, onServerPrefetch, ref } from 'vue'
import { useI18n } from 'vue-i18n'
import { useSsrDataStore } from '@/stores/ssrData'
import { curriculumApi } from '@/api/curriculum'
import { useSeo, SEO_ORIGIN } from '@/composables/useSeo'
import AppFooter from '@/components/common/AppFooter.vue'
import HomeHero from '@/components/home/HomeHero.vue'
import PrayerTimesCard from '@/components/home/PrayerTimesCard.vue'
import QuranSample from '@/components/home/QuranSample.vue'
import LearnSection from '@/components/home/LearnSection.vue'
import HadithShelf from '@/components/home/HadithShelf.vue'
import SourcesSection from '@/components/home/SourcesSection.vue'
import RoadmapSection from '@/components/home/RoadmapSection.vue'
import JoinSection from '@/components/home/JoinSection.vue'

const { t } = useI18n()

useSeo(() => ({
  description: t('home.seoDescription'),
  url:         `${SEO_ORIGIN}/`,
}))

// The praying scene and the prayer times show the same prayer.
const hero = ref(null)
const times = ref(null)
const prayer = ref(0)
let picked = false

function show(i) {
  prayer.value = i
  hero.value?.pick(i)
}
function pick(i) {
  picked = true
  show(i)
}
// Follow the real next prayer until the visitor chooses one.
function onNext(i) {
  if (!picked) show(i)
}

// ── Published tracks and their subjects ────────────────────────────
const ssr = useSsrDataStore()
const tracks = ref(ssr.get('home:tracks'))
const tracksFailed = ref(false)

async function loadTracks() {
  try {
    const list = (await curriculumApi.getTracks()).filter((track) => !track.is_beta)
    tracks.value = await Promise.all(list.map(async ({ slug, title, description }) => {
      const [name, speaker] = title.split(' — ')
      const { subjects } = await curriculumApi.getTrack(slug)
      return {
        slug,
        name,
        speaker,
        description,
        subjects: subjects.map((s) => ({ slug: s.slug, title: s.title, description: s.description })),
      }
    }))
    ssr.set('home:tracks', tracks.value)
  } catch {
    /* keep the prerendered list, or offer the Learn page */
    tracksFailed.value = !tracks.value
  }
}
onServerPrefetch(loadTracks)
onMounted(loadTracks)
</script>
