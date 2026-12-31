<template>
  <section
    v-if="last"
    class="athar-card flex items-center gap-3"
    :aria-label="t('player.continueListening')"
  >
    <button
      type="button"
      class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand text-white disabled:opacity-40 touch-manipulation"
      :aria-label="isPlaying ? t('player.pause') : t('player.play')"
      :disabled="!last.url"
      @click="toggle"
    >
      <Pause v-if="isPlaying" class="w-4 h-4" aria-hidden="true" />
      <Play v-else class="w-4 h-4" aria-hidden="true" />
    </button>

    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-brand">{{ t('player.continueListening') }}</p>
      <p class="line-clamp-2 text-base font-semibold leading-snug text-gray-900">{{ last.title }}</p>
      <p class="text-sm tabular-nums text-gray-600">
        {{ t('player.stoppedAt', { time: formatAudioTime(last.position) }) }}
      </p>
    </div>

    <RouterLink
      :to="{ name: 'lesson', params: { lessonSlug: last.slug } }"
      class="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap px-2 text-sm font-semibold text-brand hover:underline touch-manipulation"
    >
      {{ t('player.openLesson') }}
    </RouterLink>
  </section>
</template>

<script setup>
import { computed } from 'vue'
import { Pause, Play } from '@lucide/vue'
import { useI18n } from 'vue-i18n'
import { useAuthStore } from '@/stores/auth'
import { usePlayerStore } from '@/stores/player'
import { formatAudioTime, loadLastLesson } from '@/utils/lessonAudio'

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
