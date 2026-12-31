<template>
  <section
    v-if="last"
    class="athar-card flex items-center gap-3"
    :aria-label="t('player.continueListening')"
  >
    <button
      type="button"
      class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-navy text-on-navy disabled:opacity-40 touch-manipulation"
      :aria-label="isPlaying ? t('player.pause') : t('player.play')"
      :disabled="!last.url"
      @click="toggle"
    >
      <i :class="isPlaying ? 'pi pi-pause' : 'pi pi-play'" aria-hidden="true" />
    </button>

    <div class="min-w-0 flex-1">
      <p class="text-sm font-semibold text-heading">{{ t('player.continueListening') }}</p>
      <p class="line-clamp-2 text-base font-semibold leading-snug text-heading">{{ last.title }}</p>
      <p class="text-sm tabular-nums text-body">
        {{ t('player.stoppedAt', { time: formatAudioTime(last.position) }) }}
      </p>
    </div>

    <RouterLink
      :to="{ name: 'lesson', params: { lessonSlug: last.slug } }"
      class="inline-flex min-h-11 shrink-0 items-center whitespace-nowrap px-2 text-sm font-semibold text-heading hover:underline touch-manipulation"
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
