<template>
  <section
    v-if="last"
    class="athar-card relative flex flex-wrap items-center gap-4 overflow-hidden border-s-4 border-s-highlight"
    :aria-label="t('player.continueListening')"
  >
    <!-- The play button is first in DOM order and drives the shared player. -->
    <button
      type="button"
      class="inline-flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-full bg-navy text-on-navy hover:bg-navy/90 disabled:opacity-40 touch-manipulation"
      :aria-label="isPlaying ? t('player.pause') : t('player.play')"
      :disabled="!last.url"
      @click="toggle"
    >
      <i :class="isPlaying ? 'pi pi-pause' : 'pi pi-play'" aria-hidden="true" />
    </button>

    <img src="/icons/player-artwork-192.png" alt="" aria-hidden="true" class="h-12 w-12 shrink-0 rounded-control ring-1 ring-divider max-[479px]:hidden" />

    <div class="min-w-0 flex-[1_1_180px]">
      <div class="flex items-center justify-between gap-3 text-xs font-medium text-highlight">
        <span>{{ t('player.continueListening') }}</span>
      </div>
      <p class="mt-0.5 line-clamp-2 text-xl font-medium leading-snug text-heading" dir="auto">{{ last.title }}</p>
      <p class="mt-1 block text-sm tabular-nums text-body">
        {{ t('player.stoppedAt', { time: formatAudioTime(last.position) }) }}
        <span v-if="last.speaker" class="ms-2 text-body">· <bdi dir="auto">{{ last.speaker }}</bdi></span>
      </p>
      <div v-if="knownPercent !== null" class="mt-2.5 h-1.5 overflow-hidden rounded-full bg-panel" aria-hidden="true">
        <div class="h-full rounded-full bg-highlight" :style="{ width: `${knownPercent}%` }" />
      </div>
    </div>

    <RouterLink
      :to="{ name: 'lesson', params: { lessonSlug: last.slug } }"
      class="athar-btn-secondary shrink-0 !min-h-11 !px-4 text-sm no-underline"
    >
      {{ t('player.openLesson') }}
    </RouterLink>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime, loadAudioDuration, loadLastLesson } from '@/utils/lessonAudio'

const { t } = useI18n()
const auth = useAuthStore()
const player = usePlayerStore()

// Audio controls are for signed-in learners only.
const last = computed(() => {
  void player.listenVersion
  return auth.isLoggedIn ? loadLastLesson() : null
})

const isPlaying = computed(() => (
  !!last.value && player.current?.url === last.value.url && player.playing
))

const knownPercent = computed(() => {
  const item = last.value
  if (!item?.url) return null
  void player.listenVersion
  const total = loadAudioDuration(item.url)
  if (!total || !Number.isFinite(total) || total <= 0) return null
  return Math.min(100, Math.max(2, Math.round((item.position / total) * 100)))
})

function toggle() {
  const item = last.value
  if (!item?.url) return
  if (player.current?.url === item.url) {
    player.toggle()
    return
  }
  player.playQueue([{
    slug: item.slug,
    title: item.title,
    url: item.url,
    speaker: item.speaker,
    trackSlug: item.trackSlug,
    subjectSlug: item.subjectSlug,
  }], 0)
}
</script>
